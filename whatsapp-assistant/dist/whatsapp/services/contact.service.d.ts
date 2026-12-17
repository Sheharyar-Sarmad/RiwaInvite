export interface WhatsAppContact {
    jid: string;
    phoneNumber: string | null;
    name: string | null;
}
export declare class WhatsAppContactService {
    private getSocket;
    normalizeJid(jid: string): string;
    extractPhoneNumber(jid: string): string | null;
    checkWhatsAppNumber(phoneNumbers: string[]): Promise<WhatsAppContact[]>;
}
export declare const whatsappContactService: WhatsAppContactService;
