import {
    templateDetailsRepository,
} from "../database/repositories/template-details.repository.js";

class TemplateDetailsService {
    async getTemplateDetails(name: string) {
        const normalizedName = name.trim();

        if (!normalizedName) {
            return {
                success: false,
                message: "Template name is required.",
                template: null,
            };
        }

        const template =
            await templateDetailsRepository.findPublishedTemplateByName(
                normalizedName
            );

        if (!template) {
            return {
                success: false,
                message: "No published template was found.",
                template: null,
            };
        }

        return {
            success: true,
            template,
        };
    }
}

export const templateDetailsService = new TemplateDetailsService();