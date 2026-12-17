import type { AssistantStateType } from "../state/assistant.state.js";
declare class KnowledgeNode {
    execute(state: AssistantStateType): Promise<Partial<AssistantStateType>>;
}
export declare const knowledgeNode: KnowledgeNode;
export {};
