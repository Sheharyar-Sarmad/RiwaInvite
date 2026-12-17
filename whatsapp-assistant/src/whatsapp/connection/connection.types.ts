
export type WhatsAppConnectionStatus =
    | "disconnected"
    | "connecting"
    | "connected"
    | "logged_out"
    | "stopped";

export interface WhatsAppConnectionSnapshot {
    status: WhatsAppConnectionStatus;
    reconnectAttempts: number;
    lastConnectedAt: string | null;
    lastDisconnectedAt: string | null;
    lastError: string | null;
}

export interface WhatsAppConnectionConfig {
    initialReconnectDelayMs: number;
    maxReconnectDelayMs: number;
    maxReconnectAttempts: number;
}
