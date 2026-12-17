import { subscriptionRepository, } from "../database/repositories/subscription.repository.js";
class SubscriptionService {
    async getActivePlans() {
        const plans = await subscriptionRepository.findAllActivePlans();
        return {
            success: true,
            count: plans.length,
            plans,
        };
    }
    async getPlanDetails(name) {
        const plan = await subscriptionRepository.findActivePlanByName(name.trim());
        if (!plan) {
            return {
                success: false,
                message: "No active subscription plan was found.",
                plan: null,
            };
        }
        return {
            success: true,
            plan,
        };
    }
}
export const subscriptionService = new SubscriptionService();
//# sourceMappingURL=subscription.service.js.map