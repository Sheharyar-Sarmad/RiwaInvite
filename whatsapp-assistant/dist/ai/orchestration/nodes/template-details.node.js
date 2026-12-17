import { templateDetailsService } from "../../../services/template-details.service.js";
class TemplateDetailsNode {
    ignoredSearchTerms = new Set([
        "show",
        "me",
        "tell",
        "about",
        "details",
        "detail",
        "information",
        "info",
        "please",
        "give",
        "get",
        "find",
        "view",
        "see",
        "know",
        "more",
        "the",
        "of",
        "for",
        "what",
        "is",
        "are",
        "this",
        "that",
        "template",
        "design",
        "preview",
    ]);
    normalizeHttpUrl(value) {
        if (typeof value !== "string") {
            return null;
        }
        let candidate = value.trim();
        const markdownMatch = candidate.match(/^\[[^\]]*\]\((https?:\/\/[^)\s]+)\)$/i);
        const extractedUrl = markdownMatch?.[1];
        if (extractedUrl) {
            candidate = extractedUrl;
        }
        try {
            const url = new URL(candidate);
            if (url.protocol !== "https:" && url.protocol !== "http:") {
                return null;
            }
            return candidate;
        }
        catch {
            return null;
        }
    }
    extractUrls(value) {
        if (!Array.isArray(value)) {
            return [];
        }
        return [
            ...new Set(value
                .map((item) => this.normalizeHttpUrl(item))
                .filter((url) => url !== null)),
        ];
    }
    getTemplateSearchQuery(state) {
        const keywords = state.intent?.keywords ?? [];
        // Prefer extracted search keywords over the full customer question.
        const keywordQuery = keywords.join(" ").trim();
        if (keywordQuery) {
            const filteredKeywords = keywordQuery
                .split(/\s+/)
                .filter((word) => !this.ignoredSearchTerms.has(word.toLowerCase()))
                .join(" ")
                .trim();
            if (filteredKeywords) {
                return filteredKeywords;
            }
        }
        // Fall back to the extracted question when keywords are unavailable.
        return state.intent?.question?.trim() ?? "";
    }
    async execute(state) {
        if (!state.intent) {
            return {
                templateDetails: null,
                media: [],
                error: "Template intent is missing.",
            };
        }
        const templateName = this.getTemplateSearchQuery(state);
        if (!templateName) {
            return {
                templateDetails: null,
                media: [],
                error: "Please provide a template name.",
            };
        }
        try {
            const result = await templateDetailsService.getTemplateDetails(templateName);
            if (!result.success || !result.template) {
                return {
                    templateDetails: null,
                    media: [],
                    error: "The requested published template was not found.",
                };
            }
            const template = result.template;
            // Generate the URL from the actual database UUID.
            const templateWithUrl = {
                ...template,
                templateUrl: `https://riwainvite.com/template/${template.id}`,
            };
            const media = [];
            // Normalize thumbnail URL before sending.
            const thumbnailUrl = this.normalizeHttpUrl(template.thumbnailUrl);
            if (thumbnailUrl) {
                media.push({
                    type: "image",
                    url: thumbnailUrl,
                    caption: `${template.name} - Template Preview`,
                });
            }
            // Gallery images.
            for (const url of this.extractUrls(template.galleryUrls)) {
                media.push({
                    type: "image",
                    url,
                    caption: `${template.name} - Gallery Preview`,
                });
            }
            // Template video.
            for (const url of this.extractUrls(template.videoUrls)) {
                media.push({
                    type: "video",
                    url,
                    caption: `${template.name} - Video Preview`,
                });
            }
            // Template audio.
            for (const url of this.extractUrls(template.musicUrls)) {
                media.push({
                    type: "audio",
                    url,
                });
            }
            return {
                templateDetails: templateWithUrl,
                media,
                error: null,
            };
        }
        catch (caughtError) {
            console.error("[TemplateDetailsNode] Template lookup failed:", caughtError);
            return {
                templateDetails: null,
                media: [],
                error: "Unable to retrieve template details.",
            };
        }
    }
}
export const templateDetailsNode = new TemplateDetailsNode();
//# sourceMappingURL=template-details.node.js.map