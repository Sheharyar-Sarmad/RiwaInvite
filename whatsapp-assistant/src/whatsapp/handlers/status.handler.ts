
import type {
    proto,
    WASocket,
} from "@whiskeysockets/baileys";

export interface WhatsAppMessageStatusUpdate {
    messageId: string;
    remoteJid: string;
    status?: proto.WebMessageInfo.Status | null;
}

export interface WhatsAppStatusHandlerConfig {
    onStatusUpdate: (
        update: WhatsAppMessageStatusUpdate,
    ) => void | Promise<void>;
}

export function registerWhatsAppStatusHandler(
    socket: WASocket,
    config: WhatsAppStatusHandlerConfig,
): void {
    socket.ev.on("messages.update", (updates) => {
        for (const update of updates) {
            const remoteJid = update.key.remoteJid;
            const messageId = update.key.id;

            if (!remoteJid || !messageId) {
                continue;
            }

            const statusUpdate: WhatsAppMessageStatusUpdate = {
                messageId,
                remoteJid,
                ...(update.update.status !== undefined
                    ? { status: update.update.status }
                    : {}),
            };

            void Promise.resolve(
                config.onStatusUpdate(statusUpdate),
            ).catch((error: unknown) => {
                console.error(
                    "WhatsApp message status processing failed:",
                    error,
                );
            });
        }
    });
}
