import type { AssistantStateType } from "../state/assistant.state.js";
declare class CatalogNode {
    private normalizeHttpUrl;
    execute(state: AssistantStateType): Promise<Partial<AssistantStateType>>;
}
export declare const catalogNode: CatalogNode;
export {};
