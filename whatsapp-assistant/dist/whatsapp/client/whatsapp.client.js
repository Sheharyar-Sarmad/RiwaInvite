import makeWASocket, { Browsers, } from "@whiskeysockets/baileys";
export function createWhatsAppClient(config) {
    const socket = makeWASocket({
        auth: config.auth,
        browser: Browsers.windows("RiwaInvite"),
        markOnlineOnConnect: false,
        syncFullHistory: false,
        connectTimeoutMs: 60_000,
        defaultQueryTimeoutMs: 60_000,
        keepAliveIntervalMs: 25_000,
    });
    return socket;
}
//# sourceMappingURL=whatsapp.client.js.map