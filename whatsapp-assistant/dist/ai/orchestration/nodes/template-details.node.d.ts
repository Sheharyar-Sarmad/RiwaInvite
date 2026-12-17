import type { AssistantStateType } from "../state/assistant.state.js";
declare class TemplateDetailsNode {
    private readonly ignoredSearchTerms;
    private normalizeHttpUrl;
    private extractUrls;
    private getTemplateSearchQuery;
    execute(state: AssistantStateType): Promise<Partial<AssistantStateType>>;
}
export declare const templateDetailsNode: TemplateDetailsNode;
export {};
