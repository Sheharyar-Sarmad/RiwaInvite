export interface NormalizedCategories {
    categories: string[];
    eventType: string | null;
}
declare class CategoryNormalizerService {
    normalizeCategory(value: string): string | null;
    normalizeCategories(values: string[]): string[];
    expandEvent(value: string | null): NormalizedCategories;
    resolve(input: {
        category?: string | null;
        categories?: string[];
        eventType?: string | null;
        message?: string;
    }): NormalizedCategories;
}
export declare const categoryNormalizerService: CategoryNormalizerService;
export {};
