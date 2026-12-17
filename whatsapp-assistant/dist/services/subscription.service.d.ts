declare class SubscriptionService {
    getActivePlans(): Promise<{
        success: boolean;
        count: number;
        plans: {
            id: string;
            name: string;
            description: string | null;
            price: string;
            durationDays: number;
            maxSimpleTemplates: number | null;
            maxPremiumTemplates: number | null;
            allowsCustomSlug: boolean | null;
        }[];
    }>;
    getPlanDetails(name: string): Promise<{
        success: boolean;
        message: string;
        plan: null;
    } | {
        success: boolean;
        plan: {
            id: string;
            name: string;
            description: string | null;
            price: string;
            durationDays: number;
            maxSimpleTemplates: number | null;
            maxPremiumTemplates: number | null;
            allowsCustomSlug: boolean | null;
        };
        message?: never;
    }>;
}
export declare const subscriptionService: SubscriptionService;
export {};
