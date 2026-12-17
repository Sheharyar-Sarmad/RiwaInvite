declare class SubscriptionRepository {
    findAllActivePlans(): Promise<{
        id: string;
        name: string;
        description: string | null;
        price: string;
        durationDays: number;
        maxSimpleTemplates: number | null;
        maxPremiumTemplates: number | null;
        allowsCustomSlug: boolean | null;
    }[]>;
    findActivePlanByName(name: string): Promise<{
        id: string;
        name: string;
        description: string | null;
        price: string;
        durationDays: number;
        maxSimpleTemplates: number | null;
        maxPremiumTemplates: number | null;
        allowsCustomSlug: boolean | null;
    } | null>;
}
export declare const subscriptionRepository: SubscriptionRepository;
export {};
