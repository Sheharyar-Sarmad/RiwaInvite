import { and, desc, eq, ilike } from "drizzle-orm";

import { db } from "../database/database.js";
import { templateCategories, templates } from "../database/schema/index.js";

const fields = {
    id: templates.id,
    name: templates.name,
    description: templates.description,
    thumbnailUrl: templates.thumbnailUrl,
    galleryUrls: templates.galleryUrls,
    videoUrls: templates.videoUrls,
    musicUrls: templates.musicUrls,
    isPremium: templates.isPremium,
    price: templates.price,
    categoryName: templateCategories.name,
};

function publishedTemplates() {
    return db
        .select(fields)
        .from(templates)
        .innerJoin(templateCategories, eq(templates.categoryId, templateCategories.id));
}

const published = eq(templates.status, "published");

export const storefrontRepository = {
    async findTemplateById(id: string) {
        const [row] = await publishedTemplates()
            .where(and(published, eq(templates.id, id)))
            .limit(1);

        return row ?? null;
    },

    async findTemplateByExactName(name: string) {
        // Escape LIKE wildcards so customer text is matched literally.
        const literal = name.replace(/[\\%_]/g, "\\$&");
        const rows = await publishedTemplates()
            .where(and(published, ilike(templates.name, literal)))
            .limit(2);

        return rows.length === 1 ? rows[0]! : null;
    },

    listByCategory(categoryId: string, offset: number, limit: number) {
        return publishedTemplates()
            .where(and(published, eq(templates.categoryId, categoryId)))
            .orderBy(desc(templates.createdAt), desc(templates.id))
            .limit(limit)
            .offset(offset);
    },

    async findCategoryImage(categoryId: string) {
        const [row] = await db
            .select({ thumbnailUrl: templateCategories.thumbnailUrl })
            .from(templateCategories)
            .where(eq(templateCategories.id, categoryId))
            .limit(1);

        return row?.thumbnailUrl ?? null;
    },
};
