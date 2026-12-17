import type { AssistantResponse, WhatsAppMedia } from "../ai/orchestration/state/assistant.state.js";
import type { Menu } from "./session.js";
export interface Card {
    text: string;
    imageUrl: string | null;
}
export declare const homeMenu: Menu;
export interface TemplateLike {
    id: string;
    name: string;
    description: string | null;
    thumbnailUrl: string | null;
    isPremium: boolean | null;
    price: string;
    categoryName: string;
}
export declare function templateCard(template: TemplateLike, full?: boolean): Card;
export declare function home(): AssistantResponse;
export declare function categories(page?: number): Promise<AssistantResponse>;
export declare function categoryPage(categoryId: string, page?: number, requestedCount?: number): Promise<AssistantResponse>;
export declare function detailMenu(): Menu;
export declare function extraMedia(template: {
    name: string;
    galleryUrls: unknown;
    videoUrls: unknown;
    musicUrls: unknown;
}): WhatsAppMedia[];
export declare function templateById(id: string): Promise<AssistantResponse>;
export interface PlanLike {
    name: string;
    description: string | null;
    price: string;
    durationDays: number;
    maxSimpleTemplates: number | null;
    maxPremiumTemplates: number | null;
    allowsCustomSlug: boolean | null;
}
export declare function planList(plans: PlanLike[], note?: string): AssistantResponse;
export declare function plans(): Promise<AssistantResponse>;
/** Matches "show walima templates" against the categories actually in the database. */
export declare function findCategoryId(message: string): Promise<string | null>;
