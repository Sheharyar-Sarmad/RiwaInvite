import type { WhatsAppConnectionSnapshot, WhatsAppConnectionStatus } from "./connection.types.js";
export declare class WhatsAppConnectionState {
    private snapshot;
    getStatus(): WhatsAppConnectionStatus;
    getSnapshot(): WhatsAppConnectionSnapshot;
    setStatus(status: WhatsAppConnectionStatus): void;
    setReconnectAttempts(attempts: number): void;
    setError(error: string | null): void;
    resetReconnectAttempts(): void;
}
export declare const whatsappConnectionState: WhatsAppConnectionState;
