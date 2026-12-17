
import type {
    AssistantStateType,
} from "../state/assistant.state.js";

class FallbackNode {
    execute(
        state: AssistantStateType
    ): Partial<AssistantStateType> {

        const hasError = Boolean(state.error);

        const responseText = hasError
            ? "I'm having trouble processing your request right now. Please try again shortly."
            : "Welcome to RiwaInvite! I can help you explore invitation templates, view designs, check pricing, understand subscription plans, and learn about our services. What would you like to know?";

        return {
            response: {
                text: responseText,
                media: [],
            },

            requiresHumanHandoff: false,
        };
    }
}

export const fallbackNode = new FallbackNode();
