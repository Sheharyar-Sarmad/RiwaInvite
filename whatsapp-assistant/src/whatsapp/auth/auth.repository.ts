import {
    and,
    eq,
} from "drizzle-orm";

import { db } from "../../database/database.js";

import {
    whatsappAuthState,
} from "../../database/schema/whatsapp-auth.schema.js";

import type {
    EncryptedAuthRecord,
    WhatsAppAuthRepository,
} from "./auth.types.js";

const SESSION_ID = "riwainvite-primary";

class NeonWhatsAppAuthRepository
    implements WhatsAppAuthRepository {

    async get(
        recordType: string,
        recordId: string,
    ): Promise<EncryptedAuthRecord | null> {
        const [record] = await db
            .select({
                ciphertext: whatsappAuthState.ciphertext,
                iv: whatsappAuthState.iv,
                authTag: whatsappAuthState.authTag,
            })
            .from(whatsappAuthState)
            .where(
                and(
                    eq(whatsappAuthState.sessionId, SESSION_ID),
                    eq(whatsappAuthState.recordType, recordType),
                    eq(whatsappAuthState.recordId, recordId),
                ),
            )
            .limit(1);

        return record ?? null;
    }

    async set(
        recordType: string,
        recordId: string,
        record: EncryptedAuthRecord,
    ): Promise<void> {
        await db
            .insert(whatsappAuthState)
            .values({
                sessionId: SESSION_ID,
                recordType,
                recordId,
                ciphertext: record.ciphertext,
                iv: record.iv,
                authTag: record.authTag,
                updatedAt: new Date(),
            })
            .onConflictDoUpdate({
                target: [
                    whatsappAuthState.sessionId,
                    whatsappAuthState.recordType,
                    whatsappAuthState.recordId,
                ],
                set: {
                    ciphertext: record.ciphertext,
                    iv: record.iv,
                    authTag: record.authTag,
                    updatedAt: new Date(),
                },
            });
    }

    async delete(
        recordType: string,
        recordId: string,
    ): Promise<void> {
        await db
            .delete(whatsappAuthState)
            .where(
                and(
                    eq(whatsappAuthState.sessionId, SESSION_ID),
                    eq(whatsappAuthState.recordType, recordType),
                    eq(whatsappAuthState.recordId, recordId),
                ),
            );
    }
}

export const whatsappAuthRepository =
    new NeonWhatsAppAuthRepository();