
import type {
    WhatsAppConnectionSnapshot,
    WhatsAppConnectionStatus,
} from "./connection.types.js";

export class WhatsAppConnectionState {
    private snapshot: WhatsAppConnectionSnapshot = {
        status: "disconnected",
        reconnectAttempts: 0,
        lastConnectedAt: null,
        lastDisconnectedAt: null,
        lastError: null,
    };

    getStatus(): WhatsAppConnectionStatus {
        return this.snapshot.status;
    }

    getSnapshot(): WhatsAppConnectionSnapshot {
        return { ...this.snapshot };
    }

    setStatus(status: WhatsAppConnectionStatus): void {
        this.snapshot.status = status;

        if (status === "connected") {
            this.snapshot.lastConnectedAt = new Date().toISOString();
            this.snapshot.reconnectAttempts = 0;
            this.snapshot.lastError = null;
        }

        if (status === "disconnected" || status === "logged_out") {
            this.snapshot.lastDisconnectedAt = new Date().toISOString();
        }
    }

    setReconnectAttempts(attempts: number): void {
        this.snapshot.reconnectAttempts = attempts;
    }

    setError(error: string | null): void {
        this.snapshot.lastError = error;
    }

    resetReconnectAttempts(): void {
        this.snapshot.reconnectAttempts = 0;
    }
}

export const whatsappConnectionState = new WhatsAppConnectionState();
