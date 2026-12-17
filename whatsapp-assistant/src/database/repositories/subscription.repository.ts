import {
    and,
    desc,
    eq,
} from "drizzle-orm";

import { db } from "../database.js";
import { plans } from "../schema/index.js";

class SubscriptionRepository {
    async findAllActivePlans() {
        return db
            .select({
                id: plans.id,
                name: plans.name,
                description: plans.description,
                price: plans.price,
                durationDays: plans.durationDays,
                maxSimpleTemplates: plans.maxSimpleTemplates,
                maxPremiumTemplates: plans.maxPremiumTemplates,
                allowsCustomSlug: plans.allowsCustomSlug,
            })
            .from(plans)
            .where(eq(plans.isActive, true))
            .orderBy(desc(plans.price));
    }

    async findActivePlanByName(name: string) {
        const [plan] = await db
            .select({
                id: plans.id,
                name: plans.name,
                description: plans.description,
                price: plans.price,
                durationDays: plans.durationDays,
                maxSimpleTemplates: plans.maxSimpleTemplates,
                maxPremiumTemplates: plans.maxPremiumTemplates,
                allowsCustomSlug: plans.allowsCustomSlug,
            })
            .from(plans)
            .where(
                and(
                    eq(plans.isActive, true),
                    eq(plans.name, name.trim())
                )
            )
            .limit(1);

        return plan ?? null;
    }
}

export const subscriptionRepository = new SubscriptionRepository();