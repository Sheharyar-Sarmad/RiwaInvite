declare class TemplateDetailsService {
    getTemplateDetails(name: string): Promise<{
        success: boolean;
        message: string;
        template: null;
    } | {
        success: boolean;
        template: {
            id: string;
            name: string;
            description: string | null;
            thumbnailUrl: string;
            galleryUrls: unknown;
            videoUrls: unknown;
            musicUrls: unknown;
            isPremium: boolean | null;
            price: string;
            customSlugPrice: string;
            allowsCustomSlug: boolean;
            categoryName: string;
            categorySlug: string;
        };
        message?: never;
    }>;
}
export declare const templateDetailsService: TemplateDetailsService;
export {};
