import type { AssistantStateType } from "../state/assistant.state.js";
declare class ResponseNode {
    private readonly templateNotFoundError;
    private readonly subscriptionNotFoundError;
    private readonly partialSubscriptionError;
    private readonly prompt;
    private readonly chain;
    /**
     * Create a deterministic response without calling the LLM.
     */
    private deterministicResponse;
    /**
     * Convert unknown model content into readable text.
     */
    private extractResponseText;
    /**
     * Safely serialize database results for the prompt.
     */
    private serialize;
    /**
     * Validate specialist results before LLM generation.
     */
    private validateRoute;
    /**
     * Generate the final customer-facing response.
     */
    execute(state: AssistantStateType): Promise<Partial<AssistantStateType>>;
}
export declare const responseNode: ResponseNode;
export {};
