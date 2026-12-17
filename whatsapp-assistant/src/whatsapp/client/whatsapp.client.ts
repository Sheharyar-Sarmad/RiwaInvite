
import makeWASocket, {
    Browsers,
    type AuthenticationState,
    type WASocket,
} from "@whiskeysockets/baileys";

export interface WhatsAppClientConfig {
    auth: AuthenticationState;
}

export function createWhatsAppClient(
    config: WhatsAppClientConfig,
): WASocket {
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
