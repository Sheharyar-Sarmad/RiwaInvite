import { initAuthCreds, proto } from "@whiskeysockets/baileys";

import type {
  AuthenticationState,
  SignalDataTypeMap,
  SignalKeyStore,
} from "@whiskeysockets/baileys";

import { whatsappAuthRepository } from "./auth.repository.js";

import { encryptAuthValue, decryptAuthValue } from "./auth.crypto.js";

import type { WhatsAppAuthSession } from "./auth.types.js";

const CREDS_RECORD = "creds";
const CREDS_ID = "primary";

export class WhatsAppAuthStore {
  async load(): Promise<WhatsAppAuthSession> {
    const storedCreds = await whatsappAuthRepository.get(
      CREDS_RECORD,
      CREDS_ID,
    );

    const creds = storedCreds
      ? decryptAuthValue<ReturnType<typeof initAuthCreds>>(storedCreds)
      : initAuthCreds();

    const keys: SignalKeyStore = {
      get: async <T extends keyof SignalDataTypeMap>(
        type: T,
        ids: string[],
      ): Promise<{ [id: string]: SignalDataTypeMap[T] }> => {
        const result: {
          [id: string]: SignalDataTypeMap[T];
        } = {};

        const batchSize = 8;
        for (let offset = 0; offset < ids.length; offset += batchSize) {
          const batch = ids.slice(offset, offset + batchSize);
          const records = await Promise.all(
            batch.map(async (id) => ({
              id,
              stored: await whatsappAuthRepository.get(String(type), id),
            })),
          );

          for (const { id, stored } of records) {
            if (!stored) continue;

            const value = decryptAuthValue<SignalDataTypeMap[T]>(stored);

          if (type === "app-state-sync-key") {
            result[id] = proto.Message.AppStateSyncKeyData.fromObject(
              value as object,
            ) as unknown as SignalDataTypeMap[T];

            continue;
          }

            result[id] = value;
          }
        }

        return result;
      },

      set: async (data) => {
        const operations: Promise<void>[] = [];

        for (const [type, entries] of Object.entries(data)) {
          if (!entries) continue;

          for (const [id, value] of Object.entries(entries)) {
            if (value === null || value === undefined) {
              operations.push(whatsappAuthRepository.delete(type, id));
            } else {
              operations.push(
                whatsappAuthRepository.set(type, id, encryptAuthValue(value)),
              );
            }
          }
        }

        await Promise.all(operations);
      },
    };

    const state: AuthenticationState = {
      creds,
      keys,
    };

    return {
      state,

      saveCreds: async (): Promise<void> => {
        await whatsappAuthRepository.set(
          CREDS_RECORD,
          CREDS_ID,
          encryptAuthValue(creds),
        );
      },
    };
  }
}

export const whatsappAuthStore = new WhatsAppAuthStore();
