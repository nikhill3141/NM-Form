import db, { eq } from "@repo/database";
import { plansTable } from "@repo/database/schema";

import { razorpay } from "../razorpay/client";
import { INTERNAL_PLANS } from "../billing/plan-catalog";

type RazorpayPlanRecord = {
  id: string;
  period: string;
  interval: number;
  item?: {
    name?: string;
    amount?: number;
    currency?: string;
    description?: string;
  };
  notes?: Record<string, string> | null;
};

function asPlanRecord(value: unknown): RazorpayPlanRecord {
  return value as RazorpayPlanRecord;
}

function assertMatchingRazorpayPlan(
  remote: RazorpayPlanRecord,
  internal: (typeof INTERNAL_PLANS)[number],
) {
  const expectedPeriod = internal.interval === "month" ? "monthly" : "yearly";

  const matches =
    remote.period === expectedPeriod &&
    remote.interval === 1 &&
    remote.item?.amount === internal.amountPaise &&
    remote.item?.currency === internal.currency;

  if (!matches) {
    throw new Error(
      `Razorpay plan ${remote.id} does not match internal plan "${internal.slug}". ` +
        "Razorpay plans are immutable. Review the provider plan and internal pricing before proceeding.",
    );
  }
}


async function findRemotePlanBySlug(slug: string): Promise<RazorpayPlanRecord | undefined> {
  const pageSize = 100;
  let skip = 0;

  while (true) {
    const response = await razorpay.plans.all({
      count: pageSize,
      skip,
    });

    const result = response as unknown as {
      items?: RazorpayPlanRecord[];
    };

    const items = result.items ?? [];
    const found = items.find((plan) => plan.notes?.forest_forms_plan_slug === slug);

    if (found) return found;
    if (items.length < pageSize) return undefined;

    skip += items.length;
  }
}


async function getOrCreateRazorpayPlan(
  internal: (typeof INTERNAL_PLANS)[number],
  existingPlanId?: string,
): Promise<string> {
  if (internal.interval === "free") {
    throw new Error("The Free plan must not be mapped to a Razorpay Plan.");
  }

  let remote: RazorpayPlanRecord;

  if (existingPlanId) {
    // If this mapping is broken, fail rather than silently creating a
    // replacement and potentially leaving subscriptions on the old plan.
    remote = asPlanRecord(await razorpay.plans.fetch(existingPlanId));
  } else {
    const found = await findRemotePlanBySlug(internal.slug);

    // if (found) {
    //   remote = found;
    // } else {
    //   const created = await razorpay.plans.create({
    //     period: internal.interval === "month" ? "monthly" : "yearly",
    //     interval: 1,
    //     item: {
    //       name: internal.name,
    //       amount: internal.amountPaise,
    //       currency: internal.currency,
    //       description: internal.description,
    //     },
    //     notes: {
    //       forest_forms_plan_slug: internal.slug,
    //       managed_by: "forest-forms",
    //     },
    //   });

    //   remote = asPlanRecord(created);
    // }
    if (existingPlanId) {
      console.info(`Fetching Razorpay plan for "${internal.slug}"`);

      try {
        remote = asPlanRecord(await razorpay.plans.fetch(existingPlanId));
      } catch (error) {
        console.error(`Failed to fetch Razorpay plan for "${internal.slug}"`);
        throw error;
      }
    } else {
      console.info(`Searching Razorpay plans for "${internal.slug}"`);

      let found: RazorpayPlanRecord | undefined;

      try {
        found = await findRemotePlanBySlug(internal.slug);
      } catch (error) {
        console.error(`Failed to list Razorpay plans for "${internal.slug}"`);
        throw error;
      }

      if (found) {
        remote = found;
      } else {
        console.info(`Creating Razorpay plan for "${internal.slug}"`);

        try {
          const created = await razorpay.plans.create({
            period: internal.interval === "month" ? "monthly" : "yearly",
            interval: 1,
            item: {
              name: internal.name,
              amount: internal.amountPaise,
              currency: internal.currency,
              description: internal.description,
            },
            notes: {
              forest_forms_plan_slug: internal.slug,
              managed_by: "forest-forms",
            },
          });

          remote = asPlanRecord(created);
        } catch (error) {
          console.error(`Failed to create Razorpay plan for "${internal.slug}"`);
          throw error;
        }
      }
    }
  }

  assertMatchingRazorpayPlan(remote, internal);

  return remote.id;
}

async function seedInternalPlans() {
  const existingPlans = await db.select().from(plansTable);
  const existingBySlug = new Map(existingPlans.map((plan) => [plan.slug, plan]));

  // Seed the internal catalog first. Preserve provider IDs for paid plans
  // so rerunning the script does not discard an existing mapping.
  for (const internal of INTERNAL_PLANS) {
    const existing = existingBySlug.get(internal.slug);
    const existingFeatures = existing?.features as Record<string, unknown> | undefined;

    const existingRazorpayPlanId =
      internal.interval !== "free" && typeof existingFeatures?.razorpayPlanId === "string"
        ? existingFeatures.razorpayPlanId
        : undefined;

    const features = {
      ...internal.features,
      ...(existingRazorpayPlanId ? { razorpayPlanId: existingRazorpayPlanId } : {}),
    };

    await db
      .insert(plansTable)
      .values({
        slug: internal.slug,
        name: internal.name,
        description: internal.description,
        interval: internal.interval,
        amountPaise: internal.amountPaise,
        currency: internal.currency,
        features,
        isActive: true,
      })
      .onConflictDoUpdate({
        target: plansTable.slug,
        set: {
          name: internal.name,
          description: internal.description,
          interval: internal.interval,
          amountPaise: internal.amountPaise,
          currency: internal.currency,
          features,
          isActive: true,
          updatedAt: new Date(),
        },
      });
  }

  // Reconcile provider plans and persist their IDs in the existing JSON field.
  for (const internal of INTERNAL_PLANS) {
    if (internal.interval === "free") {
      console.info(`✓ Seeded ${internal.slug} (no Razorpay Plan)`);
      continue;
    }

    const [storedPlan] = await db
      .select()
      .from(plansTable)
      .where(eq(plansTable.slug, internal.slug))
      .limit(1);

    if (!storedPlan) {
      throw new Error(`Internal plan "${internal.slug}" was not seeded.`);
    }

    const storedFeatures = storedPlan.features as Record<string, unknown>;

    const storedRazorpayPlanId =
      typeof storedFeatures.razorpayPlanId === "string" ? storedFeatures.razorpayPlanId : undefined;

    const razorpayPlanId = await getOrCreateRazorpayPlan(internal, storedRazorpayPlanId);

    await db
      .update(plansTable)
      .set({
        features: {
          ...internal.features,
          razorpayPlanId,
        },
        updatedAt: new Date(),
      })
      .where(eq(plansTable.slug, internal.slug));

    console.info(`✓ Seeded ${internal.slug} → ${razorpayPlanId}`);
  }
}

seedInternalPlans().catch((error: unknown) => {
  console.error("Failed to seed Forest Forms billing plans:", error);
  process.exitCode = 1;
});
