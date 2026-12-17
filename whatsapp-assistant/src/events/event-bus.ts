
import { randomUUID } from "node:crypto";

import type {
    ApplicationEvent,
    ApplicationEventHandler,
    ApplicationEventMap,
    ApplicationEventName,
} from "./event.types.js";

// Internal storage type. Public methods remain strongly typed.
type StoredHandler = (
    event: unknown,
) => void | Promise<void>;

export class EventBus {
    private readonly listeners = new Map<
        ApplicationEventName,
        Set<StoredHandler>
    >();

    on<T extends ApplicationEventName>(
        eventName: T,
        handler: ApplicationEventHandler<T>,
    ): () => void {
        let listeners = this.listeners.get(eventName);

        if (!listeners) {
            listeners = new Set<StoredHandler>();
            this.listeners.set(eventName, listeners);
        }

        listeners.add(handler as StoredHandler);

        return () => {
            listeners?.delete(handler as StoredHandler);

            if (listeners?.size === 0) {
                this.listeners.delete(eventName);
            }
        };
    }

    async emit<T extends ApplicationEventName>(
        eventName: T,
        payload: ApplicationEventMap[T],
    ): Promise<void> {
        const event: ApplicationEvent<T> = {
            id: randomUUID(),
            name: eventName,
            occurredAt: new Date().toISOString(),
            payload,
        };

        const listeners = this.listeners.get(eventName);

        if (!listeners?.size) {
            return;
        }

        const results = await Promise.allSettled(
            [...listeners].map((handler) =>
                Promise.resolve(handler(event)),
            ),
        );

        for (const result of results) {
            if (result.status === "rejected") {
                console.error(
                    `Event handler failed for "${eventName}":`,
                    result.reason,
                );
            }
        }
    }

    off<T extends ApplicationEventName>(
        eventName: T,
        handler: ApplicationEventHandler<T>,
    ): void {
        const listeners = this.listeners.get(eventName);

        listeners?.delete(handler as StoredHandler);

        if (listeners?.size === 0) {
            this.listeners.delete(eventName);
        }
    }

    removeAllListeners<T extends ApplicationEventName>(
        eventName?: T,
    ): void {
        if (eventName) {
            this.listeners.delete(eventName);
            return;
        }

        this.listeners.clear();
    }

    listenerCount<T extends ApplicationEventName>(
        eventName: T,
    ): number {
        return this.listeners.get(eventName)?.size ?? 0;
    }
}

export const eventBus = new EventBus();
