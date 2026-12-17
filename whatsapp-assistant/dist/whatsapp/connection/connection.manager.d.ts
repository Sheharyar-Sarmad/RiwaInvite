import { type WASocket } from "@whiskeysockets/baileys";
import type { WhatsAppConnectionConfig } from "./connection.types.js";
export declare class WhatsAppConnectionManager {
    private socket;
    private startPromise;
    private reconnectTimer;
    private manuallyStopped;
    private readonly config;
    constructor(config?: WhatsAppConnectionConfig);
    getStatus(): import("./connection.types.js").WhatsAppConnectionStatus;
    getSnapshot(): import("./connection.types.js").WhatsAppConnectionSnapshot;
    getSocket(): WASocket | null;
    start(): Promise<void>;
    private startInternal;
    private handleIncomingMessage;
    private onQrReceived?;
    setQrHandler(handler: (qr: string) => void): void;
    private handleConnectionClose;
    private scheduleReconnect;
    stop(): Promise<void>;
}
export declare const whatsappConnectionManager: WhatsAppConnectionManager;
