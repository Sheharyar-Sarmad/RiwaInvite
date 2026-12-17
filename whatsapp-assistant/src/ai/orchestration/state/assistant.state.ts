
import { Annotation } from "@langchain/langgraph";

import type {
    CustomerIntent,
} from "../../schemas/intent.schema.js";

/**
 * Supported WhatsApp media types.
 */
export type WhatsAppMediaType =
    | "image"
    | "video"
    | "audio"
    | "document";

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
export type AssistantRoute =
    | "catalog"
    | "template_details"
    | "subscription"
    | "knowledge"
    | "greeting"
    | "fallback";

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
export type KnowledgeRetrievalStatus =
    | "not_run"
    | "success"
    | "no_results"
    | "failed";

/**
 * Retrieval implementation used for the request.
 */
export type KnowledgeRetrievalMode =
    | "dense"
    | "hybrid"
    | null;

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
    cards?: { text: string; imageUrl: string | null }[];
    menu?: { title: string; options: { id: string; title: string }[] } | null;
    text: string;
    media: WhatsAppMedia[];
}

/**
 * Shared state passed between LangGraph nodes.
 *
 * Each graph execution receives its own state.
 * Persistent conversation memory is not implemented here.
 */
export const AssistantState = Annotation.Root({

    // REQUEST INFORMATION

    requestId: Annotation<string>(),

    userMessage: Annotation<string>(),

    selectionId: Annotation<string | null>(),

    customerId: Annotation<string | null>(),

    whatsappUserId: Annotation<string>(),

    // INTENT AND ROUTING

    intent: Annotation<CustomerIntent | null>(),

    route: Annotation<AssistantRoute | null>(),

    // DATABASE RESULTS

    catalogResults: Annotation<unknown[]>(),

    catalogDiagnostics: Annotation<CatalogSearchDiagnostics | null>(),

    templateDetails: Annotation<Record<string, unknown> | null>(),

    subscriptionResults: Annotation<unknown[]>(),

    // RAG KNOWLEDGE

    knowledgeContext: Annotation<string>(),

    retrievalDiagnostics: Annotation<KnowledgeRetrievalDiagnostics>(),

    // MEDIA

    media: Annotation<WhatsAppMedia[]>(),

    // RESPONSE

    response: Annotation<AssistantResponse | null>(),

    // ERROR AND HUMAN HANDOFF

    error: Annotation<string | null>(),

    requiresHumanHandoff: Annotation<boolean>(),
});

export type AssistantStateType =
    typeof AssistantState.State;
