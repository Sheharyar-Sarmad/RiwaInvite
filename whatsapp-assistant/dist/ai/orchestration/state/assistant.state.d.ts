/**
 * Supported WhatsApp media types.
 */
export type WhatsAppMediaType = "image" | "video" | "audio" | "document";
/**
 * Media attachment prepared for WhatsApp delivery.
 */
export interface WhatsAppMedia {
    type: WhatsAppMediaType;
    url: string;
    caption?: string;
    filename?: string;
    mimeType?: string;
}
/**
 * Possible orchestration routes.
 */
export type AssistantRoute = "catalog" | "template_details" | "subscription" | "knowledge" | "greeting" | "fallback";
/**
 * Diagnostics collected during catalog retrieval.
 */
export interface CatalogSearchDiagnostics {
    originalQuery: string;
    categoriesSearched: string[];
    eventType: string | null;
    resultCount: number;
}
/**
 * Knowledge retrieval execution status.
 */
export type KnowledgeRetrievalStatus = "not_run" | "success" | "no_results" | "failed";
/**
 * Retrieval implementation used for the request.
 */
export type KnowledgeRetrievalMode = "dense" | "hybrid" | null;
/**
 * Diagnostics collected during RAG retrieval.
 */
export interface KnowledgeRetrievalDiagnostics {
    status: KnowledgeRetrievalStatus;
    query: string;
    mode: KnowledgeRetrievalMode;
    denseCount: number;
    sparseCount: number;
    returnedCount: number;
    executionTimeMs: number;
    sources: string[];
    topSimilarity: number | null;
    error: string | null;
}
/**
 * Final assistant response.
 */
export interface AssistantResponse {
    cards?: {
        text: string;
        imageUrl: string | null;
    }[];
    menu?: {
        title: string;
        options: {
            id: string;
            title: string;
        }[];
    } | null;
    text: string;
    media: WhatsAppMedia[];
}
/**
 * Shared state passed between LangGraph nodes.
 *
 * Each graph execution receives its own state.
 * Persistent conversation memory is not implemented here.
 */
export declare const AssistantState: import("@langchain/langgraph").AnnotationRoot<{
    requestId: import("@langchain/langgraph").LastValue<string>;
    userMessage: import("@langchain/langgraph").LastValue<string>;
    selectionId: import("@langchain/langgraph").LastValue<string | null>;
    customerId: import("@langchain/langgraph").LastValue<string | null>;
    whatsappUserId: import("@langchain/langgraph").LastValue<string>;
    intent: import("@langchain/langgraph").LastValue<{
        intent: "catalog_search" | "template_details" | "subscription_inquiry" | "plan_comparison" | "subscription_features" | "subscription_pricing" | "subscription_upgrade" | "business_question" | "greeting" | "other";
        category: string | null;
        categories: string[];
        eventType: string | null;
        isPremium: boolean | null;
        maxPrice: number | null;
        requestedCount: number | null;
        keywords: string[];
        visualPreferences: {
            colors: string[];
            styles: string[];
            themes: string[];
        };
        planNames: string[];
        question: string | null;
        mediaRequest: "video" | "none" | "images" | "link" | "all";
    } | null>;
    route: import("@langchain/langgraph").LastValue<AssistantRoute | null>;
    catalogResults: import("@langchain/langgraph").LastValue<unknown[]>;
    catalogDiagnostics: import("@langchain/langgraph").LastValue<CatalogSearchDiagnostics | null>;
    templateDetails: import("@langchain/langgraph").LastValue<Record<string, unknown> | null>;
    subscriptionResults: import("@langchain/langgraph").LastValue<unknown[]>;
    knowledgeContext: import("@langchain/langgraph").LastValue<string>;
    retrievalDiagnostics: import("@langchain/langgraph").LastValue<KnowledgeRetrievalDiagnostics>;
    media: import("@langchain/langgraph").LastValue<WhatsAppMedia[]>;
    response: import("@langchain/langgraph").LastValue<AssistantResponse | null>;
    error: import("@langchain/langgraph").LastValue<string | null>;
    requiresHumanHandoff: import("@langchain/langgraph").LastValue<boolean>;
}>;
export type AssistantStateType = typeof AssistantState.State;
