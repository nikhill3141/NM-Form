import type { PlanFeatures } from "./plan-features";

export type InternalPlanDefinition = {
  slug: string;
  name: string;
  description: string;
  interval: "free" | "month" | "year";
  amountPaise: number;
  currency: "INR";
  features: PlanFeatures;
};

export const INTERNAL_PLANS = [
  {
    slug: "free",
    name: "Free",
    description: "Get started with the essentials.",
    interval: "free",
    amountPaise: 0,
    currency: "INR",
    features: {
      formLimit: 3,
      unlimitedForms: false,
      responseLimitPerMonth: 100,
      aiQuotaPerMonth: 3,
      aiAnalysisQuotaPerMonth: 0,
      themeAccess: "default",
      fieldAccess: "basic",
      analyticsLevel: "basic",
      aiResponseAnalysis: false,
      customBranding: false,
      forestFormsBranding: true,
      priorityFeatureAccess: false,
      standardSharing: true,
    },
  },
  {
    slug: "pro-monthly",
    name: "Pro Monthly",
    description: "Full Forest Forms features, billed monthly.",
    interval: "month",
    amountPaise: 49_900,
    currency: "INR",
    features: {
      unlimitedForms: true,
      responseLimitPerMonth: 5_000,
      aiQuotaPerMonth: 100,
      aiAnalysisQuotaPerMonth: 100,
      themeAccess: "all",
      fieldAccess: "standard_and_advanced",
      analyticsLevel: "advanced",
      aiResponseAnalysis: true,
      customBranding: true,
      forestFormsBranding: false,
      priorityFeatureAccess: true,
      standardSharing: true,
    },
  },
  {
    slug: "pro-yearly",
    name: "Pro Yearly",
    description: "Full Forest Forms features, billed annually.",
    interval: "year",
    amountPaise: 499_900,
    currency: "INR",
    features: {
      unlimitedForms: true,
      responseLimitPerMonth: 5_000,
      aiQuotaPerMonth: 100,
      aiAnalysisQuotaPerMonth: 100,
      themeAccess: "all",
      fieldAccess: "standard_and_advanced",
      analyticsLevel: "advanced",
      aiResponseAnalysis: true,
      customBranding: true,
      forestFormsBranding: false,
      priorityFeatureAccess: true,
      standardSharing: true,
    },
  },
] satisfies InternalPlanDefinition[];
