export interface SendTextMessageResult {
    messageId: string;
    remoteJid: string;
}
export interface WhatsAppButtonOption {
    id: string;
    title: string;
}
export interface WhatsAppListRow {
    id: string;
    title: string;
    description?: string;
}
export interface WhatsAppListSection {
    title: string;
    rows: WhatsAppListRow[];
}
export declare class WhatsAppMessagingService {
    private getSocket;
    private validateText;
    private sendPayload;
    sendText(recipient: string, text: string): Promise<SendTextMessageResult>;
    sendButtons(recipient: string, text: string, buttons: WhatsAppButtonOption[], footer?: string): Promise<SendTextMessageResult>;
    sendList(recipient: string, text: string, buttonText: string, sections: WhatsAppListSection[], footer?: string): Promise<SendTextMessageResult>;
    sendTyping(recipient: string): Promise<void>;
    sendPaused(recipient: string): Promise<void>;
}
export declare const whatsappMessagingService: WhatsAppMessagingService;
