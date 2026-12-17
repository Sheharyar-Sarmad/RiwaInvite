import { type CatalogSearchFilters } from "../database/repositories/catalog.repository.js";
declare class CatalogService {
    searchTemplates(filters: CatalogSearchFilters & {
        eventType?: string | null;
        message?: string;
    }): Promise<{
        success: boolean;
        count: number;
        categoriesSearched: string[];
        eventType: string | null;
        templates: {
            id: string;
            name: string;
            description: string | null;
            thumbnailUrl: string;
            isPremium: boolean | null;
            price: string;
            customSlugPrice: string;
            allowsCustomSlug: boolean;
            categoryName: string;
            categorySlug: string;
        }[];
    }>;
}
export declare const catalogService: CatalogService;
export {};
