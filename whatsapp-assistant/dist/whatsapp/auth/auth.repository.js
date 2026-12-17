import { and, eq, } from "drizzle-orm";
import { db } from "../../database/database.js";
import { whatsappAuthState, } from "../../database/schema/whatsapp-auth.schema.js";
const SESSION_ID = "riwainvite-primary";
class NeonWhatsAppAuthRepository {
    async get(recordType, recordId) {
        const [record] = await db
            .select({
            ciphertext: whatsappAuthState.ciphertext,
            iv: whatsappAuthState.iv,
            authTag: whatsappAuthState.authTag,
        })
            .from(whatsappAuthState)
            .where(and(eq(whatsappAuthState.sessionId, SESSION_ID), eq(whatsappAuthState.recordType, recordType), eq(whatsappAuthState.recordId, recordId)))
            .limit(1);
        return record ?? null;
    }
    async set(recordType, recordId, record) {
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
    async delete(recordType, recordId) {
        await db
            .delete(whatsappAuthState)
            .where(and(eq(whatsappAuthState.sessionId, SESSION_ID), eq(whatsappAuthState.recordType, recordType), eq(whatsappAuthState.recordId, recordId)));
    }
}
export const whatsappAuthRepository = new NeonWhatsAppAuthRepository();
//# sourceMappingURL=auth.repository.js.map