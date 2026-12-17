import { Annotation } from "@langchain/langgraph";
/**
 * Shared state passed between LangGraph nodes.
 *
 * Each graph execution receives its own state.
 * Persistent conversation memory is not implemented here.
 */
export const AssistantState = Annotation.Root({
    // REQUEST INFORMATION
    requestId: Annotation(),
    userMessage: Annotation(),
    selectionId: Annotation(),
    customerId: Annotation(),
    whatsappUserId: Annotation(),
    // INTENT AND ROUTING
    intent: Annotation(),
    route: Annotation(),
    // DATABASE RESULTS
    catalogResults: Annotation(),
    catalogDiagnostics: Annotation(),
    templateDetails: Annotation(),
    subscriptionResults: Annotation(),
    // RAG KNOWLEDGE
    knowledgeContext: Annotation(),
    retrievalDiagnostics: Annotation(),
    // MEDIA
    media: Annotation(),
    // RESPONSE
    response: Annotation(),
    // ERROR AND HUMAN HANDOFF
    error: Annotation(),
    requiresHumanHandoff: Annotation(),
});
//# sourceMappingURL=assistant.state.js.map