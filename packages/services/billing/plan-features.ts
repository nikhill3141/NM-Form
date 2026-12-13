import { z } from "zod";

export const planFeaturesSchema = z
  .object({
    // Provider mapping. Free plans do not have a Razorpay Plan ID.
    razorpayPlanId: z.string().min(1).optional(),

    // Usage quotas. An omitted formLimit means unlimited forms.
    formLimit: z.number().int().positive().optional(),
    unlimitedForms: z.boolean().default(false),
    responseLimitPerMonth: z.number().int().nonnegative(),
    aiQuotaPerMonth: z.number().int().nonnegative(),
    aiAnalysisQuotaPerMonth: z.number().int().nonnegative(),

    // Product entitlements.
    themeAccess: z.enum(["default", "all"]),
    fieldAccess: z.enum(["basic", "standard_and_advanced"]),
    analyticsLevel: z.enum(["basic", "advanced"]),
    aiResponseAnalysis: z.boolean(),
    customBranding: z.boolean(),
    forestFormsBranding: z.boolean(),
    priorityFeatureAccess: z.boolean(),
    standardSharing: z.boolean(),
  })
  .catchall(z.unknown());

export type PlanFeatures = z.infer<typeof planFeaturesSchema>;

export function parsePlanFeatures(value: unknown): PlanFeatures {
  return planFeaturesSchema.parse(value ?? {});
}
