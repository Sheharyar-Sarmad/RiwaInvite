export interface CatalogSearchFilters {
    category?: string | null;
    categories?: string[];
    isPremium?: boolean | null;
    maxPrice?: number | null;
    keywords?: string[];
    limit?: number;
}
declare class CatalogRepository {
    getPublishedCategories(): Promise<{
        id: string;
        name: string;
        slug: string;
    }[]>;
    searchPublishedTemplates(filters: CatalogSearchFilters): Promise<{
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
    }[]>;
}
export declare const catalogRepository: CatalogRepository;
export {};
