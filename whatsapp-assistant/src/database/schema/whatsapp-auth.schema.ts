import {
    pgTable,
    varchar,
    text,
    timestamp,
    primaryKey,
} from "drizzle-orm/pg-core";

export const whatsappAuthState = pgTable(
    "whatsapp_auth_state",
    {
        sessionId: varchar("session_id", {
            length: 100,
        }).notNull(),

        recordType: varchar("record_type", {
            length: 100,
        }).notNull(),

        recordId: varchar("record_id", {
            length: 255,
        }).notNull(),

        ciphertext: text("ciphertext").notNull(),

        iv: varchar("iv", {
            length: 100,
        }).notNull(),

        authTag: varchar("auth_tag", {
            length: 100,
        }).notNull(),

        updatedAt: timestamp("updated_at", {
            withTimezone: true,
        }).defaultNow().notNull(),
    },
    (table) => [
        primaryKey({
            columns: [
                table.sessionId,
                table.recordType,
                table.recordId,
            ],
        }),
    ],
);