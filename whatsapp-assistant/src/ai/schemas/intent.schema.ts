
import { z } from "zod";

export const intentSchema = z.object({
    intent: z.enum([
        "catalog_search",
        "template_details",
        "subscription_inquiry",
        "plan_comparison",
        "subscription_features",
        "subscription_pricing",
        "subscription_upgrade",
        "business_question",
        "greeting",
        "other",
    ]),

    // Backward-compatible primary category.
    category: z.string().nullable(),

    // Multiple canonical or customer-mentioned categories.
    categories: z.array(z.string()).default([]),

    // Broad event intent, e.g. wedding, birthday, Christmas.
    eventType: z.string().nullable().default(null),

    isPremium: z.boolean().nullable(),

    maxPrice: z.number().nonnegative().nullable(),

    // Explicit customer count (bounded to keep WhatsApp responses concise).
    requestedCount: z.number().int().min(1).max(10).nullable().default(null),

    // General search terms, styles, colors and themes.
    keywords: z.array(z.string()),

    // Structured visual preferences.
    visualPreferences: z.object({
        colors: z.array(z.string()).default([]),
        styles: z.array(z.string()).default([]),
        themes: z.array(z.string()).default([]),
    }).default({
        colors: [],
        styles: [],
        themes: [],
    }),

    planNames: z.array(z.string()),

    question: z.string().nullable(),

    mediaRequest: z.enum([
        "none",
        "images",
        "video",
        "link",
        "all",
    ]),
});

export type CustomerIntent = z.infer<typeof intentSchema>;
