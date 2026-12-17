import { type AuthenticationState, type WASocket } from "@whiskeysockets/baileys";
export interface WhatsAppClientConfig {
    auth: AuthenticationState;
}
export declare function createWhatsAppClient(config: WhatsAppClientConfig): WASocket;
