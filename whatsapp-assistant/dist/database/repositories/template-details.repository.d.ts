declare class TemplateDetailsRepository {
    findPublishedTemplateByName(name: string): Promise<{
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
    } | null>;
}
export declare const templateDetailsRepository: TemplateDetailsRepository;
export {};
