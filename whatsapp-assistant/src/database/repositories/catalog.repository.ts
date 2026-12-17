
import {
    and,
    asc,
    desc,
    eq,
    ilike,
    inArray,
    lte,
    or,
} from "drizzle-orm";

import { db } from "../database.js";
import {
    templates,
    templateCategories,
} from "../schema/index.js";

export interface CatalogSearchFilters {
    category?: string | null;
    categories?: string[];
    isPremium?: boolean | null;
    maxPrice?: number | null;
    keywords?: string[];
    limit?: number;
}

class CatalogRepository {
    async getPublishedCategories() {
        return db
            .selectDistinct({
                id: templateCategories.id,
                name: templateCategories.name,
                slug: templateCategories.slug,
            })
            .from(templateCategories)
            .innerJoin(
                templates,
                eq(templates.categoryId, templateCategories.id)
            )
            .where(eq(templates.status, "published"))
            .orderBy(asc(templateCategories.name));
    }

    async searchPublishedTemplates(filters: CatalogSearchFilters) {
        const conditions = [
            eq(templates.status, "published"),
        ];

        const categories = [
            ...new Set(
                [
                    ...(filters.categories ?? []),
                    ...(filters.category ? [filters.category] : []),
                ]
                    .map((value) => value.trim())
                    .filter(Boolean),
            ),
        ];

        if (categories.length === 1) {
            conditions.push(
                ilike(templateCategories.name, categories[0]!)
            );
        } else if (categories.length > 1) {
            conditions.push(
                inArray(templateCategories.name, categories)
            );
        }

        if (
            filters.isPremium !== null &&
            filters.isPremium !== undefined
        ) {
            conditions.push(
                eq(templates.isPremium, filters.isPremium)
            );
        }

        if (
            filters.maxPrice !== null &&
            filters.maxPrice !== undefined
        ) {
            conditions.push(
                lte(templates.price, filters.maxPrice.toFixed(2))
            );
        }

        // Only use keywords as hard filters when no category
        // was selected.
        if (!categories.length && filters.keywords?.length) {
            const keywordConditions = filters.keywords
                .map((keyword) => keyword.trim())
                .filter((keyword) => keyword.length >= 2)
                .flatMap((keyword) => [
                    ilike(templates.name, `%${keyword}%`),
                    ilike(templates.description, `%${keyword}%`),
                ]);

            if (keywordConditions.length) {
                conditions.push(or(...keywordConditions)!);
            }
        }

        return db
            .select({
                id: templates.id,
                name: templates.name,
                description: templates.description,
                thumbnailUrl: templates.thumbnailUrl,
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
                eq(templates.categoryId, templateCategories.id)
            )
            .where(and(...conditions))
            .orderBy(desc(templates.createdAt))
            .limit(Math.min(Math.max(filters.limit ?? 10, 1), 20));
    }
}

export const catalogRepository = new CatalogRepository();
