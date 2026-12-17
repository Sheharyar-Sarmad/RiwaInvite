import type { WhatsAppAuthSession } from "./auth.types.js";
export declare class WhatsAppAuthStore {
    load(): Promise<WhatsAppAuthSession>;
}
export declare const whatsappAuthStore: WhatsAppAuthStore;
