
import { catalogService } from "../../../services/catalog.service.js";

import type {
    AssistantStateType,
    WhatsAppMedia,
} from "../state/assistant.state.js";

class CatalogNode {
    private normalizeHttpUrl(value: unknown): string | null {
        if (typeof value !== "string") {
            return null;
        }

        let candidate = value.trim();

        const markdownMatch = candidate.match(
            /^\[[^\]]*\]\((https?:\/\/[^)\s]+)\)$/i,
        );

        if (markdownMatch?.[1]) {
            candidate = markdownMatch[1];
        }

        try {
            const parsed = new URL(candidate);

            if (
                parsed.protocol !== "https:" &&
                parsed.protocol !== "http:"
            ) {
                return null;
            }

            return candidate;
        } catch {
            return null;
        }
    }

    async execute(
        state: AssistantStateType,
    ): Promise<Partial<AssistantStateType>> {
        if (!state.intent) {
            return {
                catalogResults: [],
                catalogDiagnostics: null,
                media: [],
                error: "Catalog search intent is missing.",
            };
        }

        try {
            const intent = state.intent;

            const results = await catalogService.searchTemplates({
                category: intent.category,
                categories: intent.categories,
                eventType: intent.eventType,
                message: state.userMessage,
                isPremium: intent.isPremium,
                maxPrice: intent.maxPrice,
                keywords: intent.keywords,
                limit: intent.requestedCount ?? 10,
            });

            const templates = results.templates.map((template) => ({
                ...template,
                templateUrl:
                    `https://riwainvite.com/template/${template.id}`,
            }));

            const media: WhatsAppMedia[] = [];

            // Catalog discovery sends a thumbnail for each result.
            // Specific media requests are handled by template details.
            for (const template of templates) {
                const thumbnailUrl =
                    this.normalizeHttpUrl(template.thumbnailUrl);

                if (!thumbnailUrl) {
                    continue;
                }

                media.push({
                    type: "image",
                    url: thumbnailUrl,
                    caption: `${template.name} — ${template.categoryName}`,
                });
            }

            return {
                catalogResults: templates,

                catalogDiagnostics: {
                    originalQuery: state.userMessage,
                    categoriesSearched: results.categoriesSearched,
                    eventType: results.eventType,
                    resultCount: results.count,
                },

                media,
                error: null,
            };
        } catch (caughtError) {
            console.error(
                "[CatalogNode] Template search failed:",
                caughtError,
            );

            return {
                catalogResults: [],
                catalogDiagnostics: null,
                media: [],
                error: "Unable to retrieve catalog information.",
            };
        }
    }
}

export const catalogNode = new CatalogNode();
