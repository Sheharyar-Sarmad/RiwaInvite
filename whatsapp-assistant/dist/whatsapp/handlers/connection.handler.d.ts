import type { WASocket } from "@whiskeysockets/baileys";
export interface WhatsAppConnectionHandlerCallbacks {
    onQr: (qr: string) => void;
    onOpen: () => void;
    onClose: (error: Error | undefined) => void;
}
export declare function registerWhatsAppConnectionHandler(socket: WASocket, callbacks: WhatsAppConnectionHandlerCallbacks): void;
