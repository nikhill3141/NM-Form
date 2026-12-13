"use client";
import { useState } from "react";
import { trpc } from "~/trpc/client";
declare global {
   interface Window {
     Razorpay?: new (options: {
       key: string;
       subscription_id: string;
       name: string;
       description: string;
       theme: { color: string };
       handler: (response: {
         razorpay_payment_id: string;
         razorpay_subscription_id: string;
         razorpay_signature: string;
       }) => void | Promise<void>;
     }) => {
       open: () => void;
       on: (event: "payment.failed", callback: (response?: unknown) => void) => void;
     };
   }
}

let razorpayScriptPromise: Promise<void> | undefined;

function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();

  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");

      script.src =
        "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;

      script.onload = () => {
        if (window.Razorpay) resolve();
        else reject(new Error("Razorpay Checkout failed to initialize."));
      };

      script.onerror = () => {
        razorpayScriptPromise = undefined;
        reject(new Error("Unable to load Razorpay Checkout."));
      };

      document.head.appendChild(script);
    });
  }

  return razorpayScriptPromise;
}

function formatPrice(amountPaise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amountPaise / 100);
}

export function PricingSection() {
  const [pendingSlug, setPendingSlug] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const plansQuery = trpc.billing.getPlans.useQuery({});
  const createSubscription = trpc.billing.createSubscription.useMutation();
  const verifySubscription = trpc.billing.verifySubscription.useMutation();
  const utils = trpc.useUtils();

async function handlePurchase(planSlug: string) {
  if (pendingSlug) return;

  setPendingSlug(planSlug);
  setError("");
  setNotice("");

  let checkoutOpened = false;

  try {
    const result = await createSubscription.mutateAsync({ planSlug });

    await loadRazorpay();

    if (!window.Razorpay) {
      throw new Error("Razorpay Checkout is unavailable.");
    }

    const checkout = new window.Razorpay({
      key: result.checkout.keyId,
      subscription_id: result.checkout.subscriptionId,
      name: "Forest Forms",
      description: `${result.plan.name} subscription`,
      theme: { color: "#6D9F70" },

      handler: async (response) => {
        try {
          // The server verifies the signature against its own
          // subscription record. Never activate access in this callback.
          await verifySubscription.mutateAsync({
            razorpaySubscriptionId: response.razorpay_subscription_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });

          await Promise.all([
            utils.billing.getCurrentPlan.invalidate(),
            utils.billing.getBillingStatus.invalidate(),
          ]);

          setNotice(
            "Subscription authorization received. We're confirming your subscription status.",
          );
        } catch {
          setError(
            "We received the Checkout response but could not verify it. Check your billing status before trying again.",
          );
        } finally {
          setPendingSlug(null);
        }
      },
    });

    checkout.on("payment.failed", () => {
      setError("Subscription authorization failed. You can try again.");
      setPendingSlug(null);
    });

    checkoutOpened = true;
    checkout.open();
  } catch (err) {
    setError(err instanceof Error ? err.message : "Unable to start subscription checkout.");
    setPendingSlug(null);
  }
}

  if (plansQuery.isLoading) {
    return (
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="animate-pulse space-y-4">
          <div className="mx-auto h-8 w-48 rounded bg-neutral-800" />
          <div className="mx-auto h-4 w-72 max-w-full rounded bg-neutral-800" />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-72 rounded-2xl border border-neutral-800 bg-neutral-900"
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (plansQuery.isError) {
    return (
      <section className="mx-auto max-w-6xl px-5 py-16 text-center">
        <p className="text-neutral-300">
          We couldn't load the available plans.
        </p>
        <button
          onClick={() => plansQuery.refetch()}
          className="mt-4 rounded-xl border border-neutral-700 px-5 py-2 text-sm hover:bg-neutral-800"
        >
          Try again
        </button>
      </section>
    );
  }

  const plans = plansQuery.data?.plans ?? [];

  return (
    <section className="relative isolate overflow-hidden bg-[#090D0A] px-5 py-20 text-white sm:py-28">
      {/* Subtle forest-inspired background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_0%,rgba(76,130,83,0.17),transparent_55%)]"
      />

      <div className="mx-auto max-w-6xl">
        <header className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#9BC79D]">
            Simple, transparent pricing
          </p>

          <h2 className="mt-5 text-3xl font-medium tracking-tight sm:text-5xl">
            Make room for{" "}
            <span className="text-[#A5CBA6]">better questions.</span>
          </h2>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-neutral-400 sm:text-base">
            Start for free. Upgrade when your forms, audience,
            and ideas need more room to grow.
          </p>
        </header>

        {error && (
          <div
            role="alert"
            className="mx-auto mt-8 max-w-2xl rounded-xl border border-red-900/70 bg-red-950/40 px-4 py-3 text-sm text-red-200"
          >
            {error}
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="mx-auto mt-8 max-w-2xl rounded-xl border border-[#456B49] bg-[#17251A] px-4 py-3 text-sm text-[#C7E5C9]"
          >
            {notice}
          </div>
        )}

        <div className="mt-12 grid items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => {
            const isFree = plan.interval === "free";
            const isFeatured =
              !isFree && plan.slug.includes("pro");
            const isPending = pendingSlug === plan.slug;

            return (
              <article
                key={plan.id}
                className={[
                  "relative flex min-w-0 flex-col rounded-2xl border p-6 sm:p-7",
                  "transition-colors duration-200",
                  isFeatured
                    ? "border-[#6E9F72] bg-[#111B13] shadow-[0_0_45px_rgba(73,121,78,0.10)]"
                    : "border-white/10 bg-white/[0.025] hover:border-white/20",
                ].join(" ")}
              >
                {isFeatured && (
                  <span className="mb-5 w-fit rounded-full border border-[#527C57] bg-[#203725] px-3 py-1 text-[11px] font-semibold tracking-wide text-[#C0E1C2]">
                    RECOMMENDED
                  </span>
                )}

                <div>
                  <h3 className="text-lg font-medium">
                    {plan.name}
                  </h3>

                  <p className="mt-2 min-h-10 text-sm leading-6 text-neutral-400">
                    {plan.description || "Built for your next idea."}
                  </p>
                </div>

                <div className="mt-7">
                  <span className="text-4xl font-semibold tracking-tight">
                    {isFree ? "Free" : formatPrice(plan.amountPaise)}
                  </span>

                  {!isFree && (
                    <span className="ml-2 text-sm text-neutral-500">
                      / {plan.interval === "month" ? "month" : "year"}
                    </span>
                  )}
                </div>

                <div className="my-7 h-px bg-white/10" />

                <div className="flex-1">
                  <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                    What's included
                  </p>

                  <ul className="mt-4 space-y-3 text-sm text-neutral-300">
                    {Object.entries(plan.features ?? {})
                      .filter(([, value]) => typeof value === "boolean" && value)
                      .slice(0, 5)
                      .map(([feature]) => (
                        <li key={feature} className="flex gap-3">
                          <span className="text-[#9BC79D]">✓</span>
                          <span>
                            {feature
                              .replace(/([A-Z])/g, " $1")
                              .replace(/[_-]/g, " ")
                              .replace(/^./, (char) => char.toUpperCase())}
                          </span>
                        </li>
                      ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isFree || pendingSlug !== null}
                  onClick={() => handlePurchase(plan.slug)}
                  className={[
                    "mt-8 flex min-h-12 w-full items-center justify-center rounded-xl px-4 py-3",
                    "text-sm font-semibold transition duration-200",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9BC79D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D0A]",
                    isFree
                      ? "cursor-default border border-white/10 bg-white/[0.03] text-neutral-500"
                      : isFeatured
                        ? "bg-[#A5CBA6] text-[#0B120C] hover:bg-[#B9D9BA]"
                        : "border border-white/15 bg-white/[0.04] text-white hover:bg-white/10",
                    pendingSlug !== null && !isPending
                      ? "cursor-not-allowed opacity-50"
                      : "",
                  ].join(" ")}
                >
                  {isPending
                    ? "Preparing checkout..."
                    : isFree
                      ? "Included to get started"
                      : `Continue with ${plan.name}`}
                </button>

                {!isFree && (
                  <p className="mt-3 text-center text-xs text-neutral-500">
                    Secure payment powered by Razorpay
                  </p>
                )}
              </article>
            );
          })}
        </div>

        <p className="mt-8 text-center text-xs leading-6 text-neutral-500">
          Prices are loaded from the Forest Forms plan catalog.
          Checkout amounts are determined by the server.
        </p>
      </div>
    </section>
  );
}
