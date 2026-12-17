
import {
    pgTable,
    uuid,
    varchar,
    text,
    integer,
    timestamp,
    index,
    uniqueIndex,
    jsonb,
    customType,
    boolean,
} from "drizzle-orm/pg-core";

const vector = customType<{
    data: number[];
    driverData: string;
}>({
    dataType() {
        return "vector(384)";
    },

    toDriver(value) {
        if (value.length !== 384 || value.some((item) => !Number.isFinite(item))) {
            throw new Error("Embedding must contain 384 finite numbers.");
        }

        return `[${value.join(",")}]`;
    },

    fromDriver(value) {
        return value
            .slice(1, -1)
            .split(",")
            .map(Number);
    },
});

export const knowledgeDocuments = pgTable(
    "knowledge_documents",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        // Stable logical identity across document versions.
        documentKey: varchar("document_key", { length: 255 }).notNull(),

        title: varchar("title", { length: 255 }).notNull(),

        source: varchar("source", { length: 500 }),

        contentHash: varchar("content_hash", { length: 64 })
            .notNull()
            .unique(),

        version: varchar("version", { length: 50 }).notNull(),

        visibility: varchar("visibility", { length: 30 })
            .notNull()
            .default("customer"),

        approvalStatus: varchar("approval_status", { length: 30 })
            .notNull()
            .default("draft"),

        active: boolean("active").notNull().default(false),

        checkedOn: varchar("checked_on", { length: 10 }),

        metadata: jsonb("metadata")
            .$type<Record<string, unknown>>()
            .notNull()
            .default({}),

        createdAt: timestamp("created_at", {
            withTimezone: true,
        }).defaultNow().notNull(),

        updatedAt: timestamp("updated_at", {
            withTimezone: true,
        }).defaultNow().notNull(),
    },
    (table) => [
        index("knowledge_documents_title_idx").on(table.title),

        index("knowledge_documents_retrieval_idx").on(
            table.visibility,
            table.approvalStatus,
            table.active,
        ),

        uniqueIndex("knowledge_documents_version_idx").on(
            table.documentKey,
            table.version,
        ),
    ],
);

export const knowledgeChunks = pgTable(
    "knowledge_chunks",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        documentId: uuid("document_id")
            .notNull()
            .references(() => knowledgeDocuments.id, {
                onDelete: "cascade",
            }),

        chunkIndex: integer("chunk_index").notNull(),

        content: text("content").notNull(),

        embedding: vector("embedding"),

        metadata: jsonb("metadata")
            .$type<Record<string, unknown>>()
            .notNull()
            .default({}),

        createdAt: timestamp("created_at", {
            withTimezone: true,
        }).defaultNow().notNull(),
    },
    (table) => [
        index("knowledge_chunks_document_id_idx").on(table.documentId),

        uniqueIndex("knowledge_chunks_document_chunk_idx").on(
            table.documentId,
            table.chunkIndex,
        ),
    ],
);
