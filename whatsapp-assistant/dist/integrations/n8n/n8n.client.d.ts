import type { N8NEventName, N8NEventPayloadMap, N8NDeliveryResult } from "./n8n.types.js";
export declare class N8NClient {
    sendEvent<T extends N8NEventName>(eventName: T, payload: N8NEventPayloadMap[T]): Promise<N8NDeliveryResult>;
}
export declare const n8nClient: N8NClient;
