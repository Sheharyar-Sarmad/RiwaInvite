import { pgTable, pgEnum, uuid, varchar, text, boolean, integer, numeric, timestamp, jsonb, } from "drizzle-orm/pg-core";
// Existing PostgreSQL enum
export const templateStatusEnum = pgEnum("template_status", [
    "draft",
    "published",
    "archived",
]);
// Template categories
export const templateCategories = pgTable("template_categories", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 50 }).notNull().unique(),
    slug: varchar("slug", { length: 50 }).notNull().unique(),
    description: text("description"),
    thumbnailUrl: text("thumbnail_url"),
    createdAt: timestamp("created_at", {
        withTimezone: true,
    })
        .notNull()
        .defaultNow(),
    updatedAt: timestamp("updated_at", {
        withTimezone: true,
    })
        .notNull()
        .defaultNow(),
});
// Invitation templates
export const templates = pgTable("templates", {
    id: uuid("id").primaryKey().defaultRandom(),
    categoryId: uuid("category_id")
        .notNull()
        .references(() => templateCategories.id, {
        onDelete: "restrict",
    }),
    name: varchar("name", { length: 100 }).notNull(),
    description: text("description"),
    thumbnailUrl: text("thumbnail_url").notNull(),
    galleryUrls: jsonb("gallery_urls").default([]),
    videoUrls: jsonb("video_urls").default([]),
    musicUrls: jsonb("music_urls").default([]),
    coreNamesConfig: jsonb("core_names_config").notNull(),
    isPremium: boolean("is_premium").default(false),
    price: numeric("price", {
        precision: 10,
        scale: 2,
    })
        .notNull()
        .default("0.00"),
    customSlugPrice: numeric("custom_slug_price", {
        precision: 10,
        scale: 2,
    })
        .notNull()
        .default("1000.00"),
    allowsCustomSlug: boolean("allows_custom_slug").notNull().default(true),
    status: templateStatusEnum("status").notNull().default("draft"),
    createdAt: timestamp("created_at", {
        withTimezone: true,
    })
        .notNull()
        .defaultNow(),
    updatedAt: timestamp("updated_at", {
        withTimezone: true,
    })
        .notNull()
        .defaultNow(),
});
// Subscription plans
export const plans = pgTable("plans", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 50 }).notNull(),
    description: text("description"),
    price: numeric("price", {
        precision: 10,
        scale: 2,
    }).notNull(),
    durationDays: integer("duration_days").notNull(),
    maxSimpleTemplates: integer("max_simple_templates").default(3),
    maxPremiumTemplates: integer("max_premium_templates").default(3),
    allowsCustomSlug: boolean("allows_custom_slug").default(false),
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at", {
        withTimezone: true,
    }).defaultNow(),
    updatedAt: timestamp("updated_at", {
        withTimezone: true,
    }).defaultNow(),
});
//# sourceMappingURL=catalog.schema.js.map