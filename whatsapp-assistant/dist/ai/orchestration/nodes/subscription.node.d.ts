import type { AssistantStateType } from "../state/assistant.state.js";
declare class SubscriptionNode {
    execute(state: AssistantStateType): Promise<Partial<AssistantStateType>>;
}
export declare const subscriptionNode: SubscriptionNode;
export {};
