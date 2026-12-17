import { DisconnectReason, } from "@whiskeysockets/baileys";
import qrcode from "qrcode-terminal";
import { assistantOrchestrator, } from "../../ai/orchestration/assistant.orchestrator.js";
import { whatsappAuthStore, } from "../auth/auth.store.js";
import { createWhatsAppClient, } from "../client/whatsapp.client.js";
import { deliverResponse, inOrder, } from "../../storefront/whatsapp.js";
import { registerWhatsAppConnectionHandler, } from "../handlers/connection.handler.js";
import { registerWhatsAppMessageHandler, } from "../handlers/message.handler.js";
import { registerWhatsAppStatusHandler, } from "../handlers/status.handler.js";
import { whatsappConnectionState, } from "./connection.state.js";
const DEFAULT_CONFIG = {
    initialReconnectDelayMs: 2_000,
    maxReconnectDelayMs: 30_000,
    maxReconnectAttempts: 12,
};
export class WhatsAppConnectionManager {
    socket = null;
    startPromise = null;
    reconnectTimer = null;
    manuallyStopped = false;
    config;
    constructor(config = DEFAULT_CONFIG) {
        this.config = config;
    }
    getStatus() {
        return whatsappConnectionState.getStatus();
    }
    getSnapshot() {
        return whatsappConnectionState.getSnapshot();
    }
    getSocket() {
        return this.socket;
    }
    async start() {
        if (this.socket ||
            this.startPromise ||
            this.getStatus() === "connecting" ||
            this.getStatus() === "connected") {
            console.log("[WhatsApp] Already started or starting.");
            return;
        }
        this.manuallyStopped = false;
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }
        this.startPromise = this.startInternal();
        try {
            await this.startPromise;
        }
        finally {
            this.startPromise = null;
        }
    }
    async startInternal() {
        whatsappConnectionState.setStatus("connecting");
        try {
            console.log("[WhatsApp] Initializing connection...");
            const authSession = await whatsappAuthStore.load();
            if (this.manuallyStopped) {
                return;
            }
            const socket = createWhatsAppClient({
                auth: authSession.state,
            });
            this.socket = socket;
            socket.ev.on("creds.update", () => {
                void authSession.saveCreds().catch((error) => {
                    console.error("[WhatsApp] Failed to persist credentials:", error);
                });
            });
            registerWhatsAppConnectionHandler(socket, {
                onQr: (qr) => {
                    console.log("[WhatsApp] Pairing QR received.");
                    if (process.env.WHATSAPP_QR_TERMINAL === "true") {
                        console.log("[WhatsApp] Scan using WhatsApp > Linked Devices.");
                        qrcode.generate(qr, {
                            small: true,
                        });
                    }
                    this.onQrReceived?.(qr);
                },
                onOpen: () => {
                    whatsappConnectionState.setStatus("connected");
                    whatsappConnectionState.resetReconnectAttempts();
                    console.log("[WhatsApp] Connected successfully.");
                },
                onClose: (error) => {
                    this.handleConnectionClose(socket, error);
                },
            });
            registerWhatsAppMessageHandler(socket, {
                onMessage: async (message) => {
                    await this.handleIncomingMessage(message);
                },
            });
            registerWhatsAppStatusHandler(socket, {
                onStatusUpdate: async (update) => {
                    console.log("[WhatsApp] Message status updated:", update);
                },
            });
        }
        catch (error) {
            this.socket = null;
            whatsappConnectionState.setStatus("disconnected");
            whatsappConnectionState.setError(error instanceof Error
                ? error.message
                : "WhatsApp initialization failed.");
            console.error("[WhatsApp] Initialization failed:", error);
            if (!this.manuallyStopped) {
                this.scheduleReconnect();
            }
            throw error;
        }
    }
    async handleIncomingMessage(message) {
        await inOrder(message.sender, async () => {
            try {
                console.log(`[Assistant] Processing message: ${message.messageId}`);
                const result = await assistantOrchestrator.processMessage({
                    message: message.text || message.interaction?.title || "menu",
                    whatsappUserId: message.sender,
                    customerId: null,
                    selectionId: message.interaction?.id ?? null,
                });
                if (!result.response || !this.socket) {
                    console.warn(`[Assistant] No reply sent for ${message.messageId}.`);
                    return;
                }
                await deliverResponse(this.socket, message.remoteJid, result.response);
                console.log(`[Assistant] Reply sent for ${message.messageId}.`);
            }
            catch (error) {
                console.error(`[Assistant] Message processing failed for ${message.messageId}:`, error);
            }
        });
    }
    onQrReceived;
    setQrHandler(handler) {
        this.onQrReceived = handler;
    }
    handleConnectionClose(socket, error) {
        if (this.socket !== socket) {
            return;
        }
        this.socket = null;
        const statusCode = error?.output?.statusCode;
        const errorMessage = error?.message ?? "Connection closed.";
        whatsappConnectionState.setError(errorMessage);
        if (statusCode === DisconnectReason.loggedOut) {
            whatsappConnectionState.setStatus("logged_out");
            console.error("[WhatsApp] Session logged out. Manual re-pairing required.");
            return;
        }
        whatsappConnectionState.setStatus("disconnected");
        console.warn("[WhatsApp] Connection closed:", errorMessage);
        if (!this.manuallyStopped) {
            this.scheduleReconnect();
        }
    }
    scheduleReconnect() {
        if (this.manuallyStopped || this.reconnectTimer) {
            return;
        }
        const attempts = whatsappConnectionState.getSnapshot().reconnectAttempts;
        if (attempts >= this.config.maxReconnectAttempts) {
            whatsappConnectionState.setStatus("stopped");
            console.error("[WhatsApp] Maximum reconnect attempts reached.");
            return;
        }
        const nextAttempt = attempts + 1;
        whatsappConnectionState.setReconnectAttempts(nextAttempt);
        const delay = Math.min(this.config.initialReconnectDelayMs *
            2 ** (nextAttempt - 1), this.config.maxReconnectDelayMs);
        console.log(`[WhatsApp] Reconnect attempt ${nextAttempt} in ${delay}ms.`);
        this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null;
            void this.start().catch((error) => {
                console.error("[WhatsApp] Reconnection initialization failed:", error);
            });
        }, delay);
    }
    async stop() {
        this.manuallyStopped = true;
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }
        const socket = this.socket;
        this.socket = null;
        if (socket) {
            socket.end(new Error("WhatsApp connection stopped manually."));
        }
        whatsappConnectionState.setStatus("stopped");
        console.log("[WhatsApp] Connection stopped.");
    }
}
export const whatsappConnectionManager = new WhatsAppConnectionManager();
//# sourceMappingURL=connection.manager.js.map