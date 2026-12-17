
import {
    subscriptionService,
} from "../../../services/subscription.service.js";

import type {
    AssistantStateType,
} from "../state/assistant.state.js";

class SubscriptionNode {
    async execute(
        state: AssistantStateType
    ): Promise<Partial<AssistantStateType>> {
        if (!state.intent) {
            return {
                subscriptionResults: [],
                error: "Subscription intent is missing.",
            };
        }

        try {
            const requestedPlans = [
                ...new Set(
                    (state.intent.planNames ?? [])
                        .map((name) => name.trim())
                        .filter(Boolean)
                ),
            ];

            // Retrieve specifically requested plans.
            if (requestedPlans.length > 0) {
                const results = await Promise.allSettled(
                    requestedPlans.map((name) =>
                        subscriptionService.getPlanDetails(name)
                    )
                );

                const plans = results.flatMap((result) => {
                    if (result.status !== "fulfilled") {
                        return [];
                    }

                    const { success, plan } = result.value;

                    return success && plan ? [plan] : [];
                });

                const failedCount = results.length - plans.length;

                if (plans.length === 0) {
                    return {
                        subscriptionResults: [],
                        error:
                            "Unable to find the requested subscription plan information.",
                    };
                }

                return {
                    subscriptionResults: plans,
                    error:
                        failedCount > 0
                            ? "Some requested subscription plans could not be retrieved."
                            : null,
                };
            }

            // Retrieve all currently active plans.
            const result =
                await subscriptionService.getActivePlans();

            const plans = result.plans ?? [];

            return {
                subscriptionResults: plans,
                error: null,
            };
        } catch (caughtError) {
            console.error(
                "[SubscriptionNode] Subscription retrieval failed:",
                caughtError
            );

            return {
                subscriptionResults: [],
                error: "Unable to retrieve subscription information.",
            };
        }
    }
}

export const subscriptionNode = new SubscriptionNode();
