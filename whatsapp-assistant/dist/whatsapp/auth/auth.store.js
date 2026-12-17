import { initAuthCreds, proto } from "@whiskeysockets/baileys";
import { whatsappAuthRepository } from "./auth.repository.js";
import { encryptAuthValue, decryptAuthValue } from "./auth.crypto.js";
const CREDS_RECORD = "creds";
const CREDS_ID = "primary";
export class WhatsAppAuthStore {
    async load() {
        const storedCreds = await whatsappAuthRepository.get(CREDS_RECORD, CREDS_ID);
        const creds = storedCreds
            ? decryptAuthValue(storedCreds)
            : initAuthCreds();
        const keys = {
            get: async (type, ids) => {
                const result = {};
                const batchSize = 8;
                for (let offset = 0; offset < ids.length; offset += batchSize) {
                    const batch = ids.slice(offset, offset + batchSize);
                    const records = await Promise.all(batch.map(async (id) => ({
                        id,
                        stored: await whatsappAuthRepository.get(String(type), id),
                    })));
                    for (const { id, stored } of records) {
                        if (!stored)
                            continue;
                        const value = decryptAuthValue(stored);
                        if (type === "app-state-sync-key") {
                            result[id] = proto.Message.AppStateSyncKeyData.fromObject(value);
                            continue;
                        }
                        result[id] = value;
                    }
                }
                return result;
            },
            set: async (data) => {
                const operations = [];
                for (const [type, entries] of Object.entries(data)) {
                    if (!entries)
                        continue;
                    for (const [id, value] of Object.entries(entries)) {
                        if (value === null || value === undefined) {
                            operations.push(whatsappAuthRepository.delete(type, id));
                        }
                        else {
                            operations.push(whatsappAuthRepository.set(type, id, encryptAuthValue(value)));
                        }
                    }
                }
                await Promise.all(operations);
            },
        };
        const state = {
            creds,
            keys,
        };
        return {
            state,
            saveCreds: async () => {
                await whatsappAuthRepository.set(CREDS_RECORD, CREDS_ID, encryptAuthValue(creds));
            },
        };
    }
}
export const whatsappAuthStore = new WhatsAppAuthStore();
//# sourceMappingURL=auth.store.js.map