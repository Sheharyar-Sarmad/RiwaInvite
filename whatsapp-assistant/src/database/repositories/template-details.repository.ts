import {
    and,
    desc,
    eq,
    ilike,
    or,
    sql,
} from "drizzle-orm";

import { db } from "../database.js";
import {
    templates,
    templateCategories,
} from "../schema/index.js";

class TemplateDetailsRepository {
    async findPublishedTemplateByName(name: string) {
        const normalizedName = name.trim();

        if (!normalizedName) {
            return null;
        }

        const searchTerms = [
            ...new Set(
                normalizedName
                    .split(/\s+/)
                    .map((term) => term.trim())
                    .filter((term) => term.length >= 3),
            ),
        ];

        const conditions = [
            eq(templates.status, "published"),
        ];

        const terms = searchTerms.length > 0
            ? searchTerms
            : [normalizedName];

        conditions.push(
            or(
                ...terms.map((term) =>
                    ilike(templates.name, `%${term}%`),
                ),
            )!,
        );

        const [template] = await db
            .select({
                id: templates.id,
                name: templates.name,
                description: templates.description,
                thumbnailUrl: templates.thumbnailUrl,
                galleryUrls: templates.galleryUrls,
                videoUrls: templates.videoUrls,
                musicUrls: templates.musicUrls,
                isPremium: templates.isPremium,
                price: templates.price,
                customSlugPrice: templates.customSlugPrice,
                allowsCustomSlug: templates.allowsCustomSlug,
                categoryName: templateCategories.name,
                categorySlug: templateCategories.slug,
            })
            .from(templates)
            .innerJoin(
                templateCategories,
                eq(templates.categoryId, templateCategories.id),
            )
            .where(and(...conditions))
            .orderBy(
                sql`CASE
                    WHEN lower(${templates.name}) = lower(${normalizedName})
                    THEN 0
                    WHEN lower(${templates.name}) LIKE ${`%${terms[0]}%`}
                    THEN 1
                    ELSE 2
                END`,
                desc(templates.createdAt),
            )
            .limit(1);

        return template ?? null;
    }
}

export const templateDetailsRepository =
    new TemplateDetailsRepository();
