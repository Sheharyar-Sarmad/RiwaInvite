import type { ApplicationEventHandler, ApplicationEventMap, ApplicationEventName } from "./event.types.js";
export declare class EventBus {
    private readonly listeners;
    on<T extends ApplicationEventName>(eventName: T, handler: ApplicationEventHandler<T>): () => void;
    emit<T extends ApplicationEventName>(eventName: T, payload: ApplicationEventMap[T]): Promise<void>;
    off<T extends ApplicationEventName>(eventName: T, handler: ApplicationEventHandler<T>): void;
    removeAllListeners<T extends ApplicationEventName>(eventName?: T): void;
    listenerCount<T extends ApplicationEventName>(eventName: T): number;
}
export declare const eventBus: EventBus;
