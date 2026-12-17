import { z } from "zod";
export declare const intentSchema: z.ZodObject<{
    intent: z.ZodEnum<{
        catalog_search: "catalog_search";
        template_details: "template_details";
        subscription_inquiry: "subscription_inquiry";
        plan_comparison: "plan_comparison";
        subscription_features: "subscription_features";
        subscription_pricing: "subscription_pricing";
        subscription_upgrade: "subscription_upgrade";
        business_question: "business_question";
        greeting: "greeting";
        other: "other";
    }>;
    category: z.ZodNullable<z.ZodString>;
    categories: z.ZodDefault<z.ZodArray<z.ZodString>>;
    eventType: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    isPremium: z.ZodNullable<z.ZodBoolean>;
    maxPrice: z.ZodNullable<z.ZodNumber>;
    requestedCount: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
    keywords: z.ZodArray<z.ZodString>;
    visualPreferences: z.ZodDefault<z.ZodObject<{
        colors: z.ZodDefault<z.ZodArray<z.ZodString>>;
        styles: z.ZodDefault<z.ZodArray<z.ZodString>>;
        themes: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>>;
    planNames: z.ZodArray<z.ZodString>;
    question: z.ZodNullable<z.ZodString>;
    mediaRequest: z.ZodEnum<{
        video: "video";
        none: "none";
        images: "images";
        link: "link";
        all: "all";
    }>;
}, z.core.$strip>;
export type CustomerIntent = z.infer<typeof intentSchema>;
