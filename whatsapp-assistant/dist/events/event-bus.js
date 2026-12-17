import { randomUUID } from "node:crypto";
export class EventBus {
    listeners = new Map();
    on(eventName, handler) {
        let listeners = this.listeners.get(eventName);
        if (!listeners) {
            listeners = new Set();
            this.listeners.set(eventName, listeners);
        }
        listeners.add(handler);
        return () => {
            listeners?.delete(handler);
            if (listeners?.size === 0) {
                this.listeners.delete(eventName);
            }
        };
    }
    async emit(eventName, payload) {
        const event = {
            id: randomUUID(),
            name: eventName,
            occurredAt: new Date().toISOString(),
            payload,
        };
        const listeners = this.listeners.get(eventName);
        if (!listeners?.size) {
            return;
        }
        const results = await Promise.allSettled([...listeners].map((handler) => Promise.resolve(handler(event))));
        for (const result of results) {
            if (result.status === "rejected") {
                console.error(`Event handler failed for "${eventName}":`, result.reason);
            }
        }
    }
    off(eventName, handler) {
        const listeners = this.listeners.get(eventName);
        listeners?.delete(handler);
        if (listeners?.size === 0) {
            this.listeners.delete(eventName);
        }
    }
    removeAllListeners(eventName) {
        if (eventName) {
            this.listeners.delete(eventName);
            return;
        }
        this.listeners.clear();
    }
    listenerCount(eventName) {
        return this.listeners.get(eventName)?.size ?? 0;
    }
}
export const eventBus = new EventBus();
//# sourceMappingURL=event-bus.js.map