
import type {
    AssistantRoute,
    AssistantStateType,
} from "../state/assistant.state.js";

class RouterNode {
    execute(
        state: AssistantStateType
    ): Partial<AssistantStateType> {

        if (!state.intent || state.error) {
            return {
                route: "fallback",
            };
        }

        const { intent } = state;

        let route: AssistantRoute;

        switch (intent.intent) {

            case "catalog_search": {
                route = "catalog";
                break;
            }

            case "template_details": {
                route = "template_details";
                break;
            }

            case "subscription_inquiry":
            case "plan_comparison":
            case "subscription_features":
            case "subscription_pricing":
            case "subscription_upgrade": {
                route = "subscription";
                break;
            }

            case "business_question": {
                route = "knowledge";
                break;
            }

            case "greeting": {
                route = "greeting";
                break;
            }

            case "other":
            default: {
                route = "fallback";
                break;
            }
        }

        return {
            route,
            error: null,
        };
    }
}

export const routerNode = new RouterNode();
