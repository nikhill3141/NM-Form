import db, { and, eq, or } from "@repo/database";
import { paymentsTable, subscriptionsTable, webhookEventsTable } from "@repo/database/schema";

type RazorpayWebhookEvent = {
  entity?: string;
  event?: string;
  created_at?: number;
  payload?: {
    subscription?: {
      entity?: {
        id?: string;
        status?: string;
        current_start?: number | null;
        current_end?: number | null;
        ended_at?: number | null;
        notes?: Record<string, string>;
      };
    };
    payment?: {
      entity?: {
        id?: string;
        order_id?: string | null;
        invoice_id?: string | null;
        status?: string;
        amount?: number;
        currency?: string;
        error_code?: string | null;
        error_description?: string | null;
        created_at?: number;
      };
    };
  };
};

function toDate(value?: number | null): Date | null {
  return typeof value === "number" && value > 0 ? new Date(value * 1000) : null;
}

function getSubscriptionStatus(
  eventName: string,
  razorpayStatus?: string,
): "pending" | "active" | "past_due" | "cancelled" | "expired" | "halted" | null {
  switch (eventName) {
    case "subscription.activated":
    case "subscription.authenticated":
    case "subscription.resumed":
      return "active";

    case "subscription.pending":
      return "past_due";

    case "subscription.halted":
      return "halted";

    case "subscription.cancelled":
      return "cancelled";

    case "subscription.completed":
      return "expired";
  }

  switch (razorpayStatus) {
    case "created":
      return "pending";
    case "authenticated":
    case "active":
      return "active";
    case "pending":
      return "past_due";
    case "halted":
      return "halted";
    case "cancelled":
      return "cancelled";
    case "completed":
    case "expired":
      return "expired";
    default:
      return null;
  }
}

function getPaymentStatus(
  eventName: string,
  razorpayStatus?: string,
): "authorized" | "captured" | "failed" | "refunded" | null {
  switch (eventName) {
    case "payment.authorized":
      return "authorized";
    case "payment.captured":
    case "order.paid":
      return "captured";
    case "payment.failed":
      return "failed";
    case "payment.refunded":
      return "refunded";
  }

  switch (razorpayStatus) {
    case "authorized":
      return "authorized";
    case "captured":
      return "captured";
    case "failed":
      return "failed";
    case "refunded":
      return "refunded";
    default:
      return null;
  }
}

async function updateSubscription(event: RazorpayWebhookEvent) {
  const subscriptionEntity = event.payload?.subscription?.entity;

  if (!subscriptionEntity?.id) return;

  const status = getSubscriptionStatus(event.event ?? "", subscriptionEntity.status);

  if (!status) return;

  const [existing] = await db
    .select()
    .from(subscriptionsTable)
    .where(eq(subscriptionsTable.providerSubscriptionId, subscriptionEntity.id))
    .limit(1);

  if (!existing) {
    throw new Error(`Subscription not found for Razorpay ID ${subscriptionEntity.id}`);
  }

  const currentPeriodStart = toDate(subscriptionEntity.current_start);
  const currentPeriodEnd = toDate(subscriptionEntity.current_end);
  const endedAt = toDate(subscriptionEntity.ended_at);

  await db
    .update(subscriptionsTable)
    .set({
      status,
      ...(currentPeriodStart ? { currentPeriodStart } : {}),
      ...(currentPeriodEnd ? { currentPeriodEnd } : {}),
      ...(status === "cancelled" ? { canceledAt: endedAt ?? new Date() } : {}),
      ...(status === "expired" ? { endedAt: endedAt ?? new Date() } : {}),
      updatedAt: new Date(),
    })
    .where(eq(subscriptionsTable.id, existing.id));
}

async function updatePayment(event: RazorpayWebhookEvent) {
  const paymentEntity = event.payload?.payment?.entity;

  if (!paymentEntity?.id) return;

  const nextStatus = getPaymentStatus(event.event ?? "", paymentEntity.status);

  if (!nextStatus) return;

  const conditions = [eq(paymentsTable.providerPaymentId, paymentEntity.id)];

  if (paymentEntity.order_id) {
    conditions.push(eq(paymentsTable.providerOrderId, paymentEntity.order_id));
  }

  if (paymentEntity.invoice_id) {
    conditions.push(eq(paymentsTable.providerInvoiceId, paymentEntity.invoice_id));
  }

  const [existing] = await db
    .select()
    .from(paymentsTable)
    .where(or(...conditions))
    .limit(1);

  // Some subscription charge payments may not correspond to a
  // locally created one-time payment. Do not create arbitrary rows.
  if (!existing) return;

  // Do not allow delayed authorization/failure events to downgrade
  // a payment that has already been captured.
  if (existing.status === "captured" && nextStatus !== "refunded") {
    return;
  }

  const [updated] = await db
    .update(paymentsTable)
    .set({
      status: nextStatus,
      providerPaymentId: paymentEntity.id,
      ...(paymentEntity.invoice_id ? { providerInvoiceId: paymentEntity.invoice_id } : {}),
      ...(nextStatus === "captured"
        ? { paidAt: toDate(paymentEntity.created_at) ?? new Date() }
        : {}),
      ...(nextStatus === "failed"
        ? {
            failureCode: paymentEntity.error_code ?? null,
            failureReason: paymentEntity.error_description ?? null,
          }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(paymentsTable.id, existing.id))
    .returning();

  if (!updated) {
    throw new Error(`Failed to update payment ${existing.id}`);
  }
}

export async function handleRazorpayWebhook(input: { eventId: string; event: unknown }) {
  if (!input.eventId.trim()) {
    throw new Error("Razorpay event ID is required");
  }

  const event = input.event as RazorpayWebhookEvent;

  if (!event || event.entity !== "event" || typeof event.event !== "string" || !event.payload) {
    throw new Error("Invalid Razorpay event payload");
  }

  // Atomic insert using the unique (provider, providerEventId) index.
  const [inserted] = await db
    .insert(webhookEventsTable)
    .values({
      provider: "razorpay",
      providerEventId: input.eventId,
      eventType: event.event,
      status: "received",
      payload: event as Record<string, unknown>,
    })
    .onConflictDoNothing()
    .returning({ id: webhookEventsTable.id });

  if (!inserted) {
    // The event has already been durably received.
    return {
      received: true,
      duplicate: true,
    };
  }

  await db
    .update(webhookEventsTable)
    .set({
      status: "processing",
      updatedAt: new Date(),
    })
    .where(eq(webhookEventsTable.id, inserted.id));

  try {
    await updateSubscription(event);
    await updatePayment(event);

    await db
      .update(webhookEventsTable)
      .set({
        status: "processed",
        processedAt: new Date(),
        errorMessage: null,
        updatedAt: new Date(),
      })
      .where(eq(webhookEventsTable.id, inserted.id));

    return {
      received: true,
      duplicate: false,
      processed: true,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown webhook error";

    await db
      .update(webhookEventsTable)
      .set({
        status: "failed",
        errorMessage: message.slice(0, 1000),
        updatedAt: new Date(),
      })
      .where(eq(webhookEventsTable.id, inserted.id));

    throw error;
  }
}
