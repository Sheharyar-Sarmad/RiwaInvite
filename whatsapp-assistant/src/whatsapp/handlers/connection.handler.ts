
import type { WASocket } from "@whiskeysockets/baileys";

export interface WhatsAppConnectionHandlerCallbacks {
    onQr: (qr: string) => void;
    onOpen: () => void;
    onClose: (error: Error | undefined) => void;
}

export function registerWhatsAppConnectionHandler(
    socket: WASocket,
    callbacks: WhatsAppConnectionHandlerCallbacks,
): void {
    socket.ev.on("connection.update", (update) => {
        if (update.qr) {
            callbacks.onQr(update.qr);
        }

        if (update.connection === "open") {
            callbacks.onOpen();
        }

        if (update.connection === "close") {
            callbacks.onClose(update.lastDisconnect?.error);
        }
    });
}
