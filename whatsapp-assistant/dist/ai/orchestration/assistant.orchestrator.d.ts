import type { AssistantStateType } from "./state/assistant.state.js";
export interface AssistantRequest {
    message: string;
    whatsappUserId: string;
    customerId?: string | null;
    selectionId?: string | null;
}
declare class AssistantOrchestrator {
    processMessage(request: AssistantRequest): Promise<AssistantStateType>;
}
export declare const assistantOrchestrator: AssistantOrchestrator;
export {};
