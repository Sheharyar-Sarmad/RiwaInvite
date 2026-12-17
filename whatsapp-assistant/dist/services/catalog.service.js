import { catalogRepository, } from "../database/repositories/catalog.repository.js";
import { categoryNormalizerService, } from "./category-normalizer.service.js";
class CatalogService {
    async searchTemplates(filters) {
        const limit = Math.min(Math.max(filters.limit ?? 10, 1), 20);
        const resolved = categoryNormalizerService.resolve({
            category: filters.category ?? null,
            categories: filters.categories ?? [],
            eventType: filters.eventType ?? null,
            message: filters.message ?? "",
        });
        const normalizedFilters = {
            ...filters,
            category: null,
            categories: resolved.categories,
            limit,
        };
        const templates = await catalogRepository.searchPublishedTemplates(normalizedFilters);
        return {
            success: true,
            count: templates.length,
            categoriesSearched: resolved.categories,
            eventType: resolved.eventType,
            templates,
        };
    }
}
export const catalogService = new CatalogService();
//# sourceMappingURL=catalog.service.js.map