
CREATE TABLE "knowledge_documents" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "document_key" varchar(255) NOT NULL,
    "title" varchar(255) NOT NULL,
    "source" varchar(500),
    "content_hash" varchar(64) NOT NULL,
    "version" varchar(50) NOT NULL,
    "visibility" varchar(30) DEFAULT 'customer' NOT NULL,
    "approval_status" varchar(30) DEFAULT 'draft' NOT NULL,
    "active" boolean DEFAULT false NOT NULL,
    "checked_on" varchar(10),
    "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT "knowledge_documents_content_hash_unique"
        UNIQUE("content_hash")
);

--> statement-breakpoint

CREATE TABLE "knowledge_chunks" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "document_id" uuid NOT NULL,
    "chunk_index" integer NOT NULL,
    "content" text NOT NULL,
    "embedding" vector(384),
    "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

--> statement-breakpoint

ALTER TABLE "knowledge_chunks"
ADD CONSTRAINT "knowledge_chunks_document_id_knowledge_documents_id_fk"
FOREIGN KEY ("document_id")
REFERENCES "public"."knowledge_documents"("id")
ON DELETE cascade ON UPDATE no action;

--> statement-breakpoint

CREATE INDEX "knowledge_documents_title_idx"
ON "knowledge_documents" USING btree ("title");

--> statement-breakpoint

CREATE INDEX "knowledge_documents_retrieval_idx"
ON "knowledge_documents" USING btree (
    "visibility",
    "approval_status",
    "active"
);

--> statement-breakpoint

CREATE UNIQUE INDEX "knowledge_documents_version_idx"
ON "knowledge_documents" USING btree (
    "document_key",
    "version"
);

--> statement-breakpoint

CREATE INDEX "knowledge_chunks_document_id_idx"
ON "knowledge_chunks" USING btree ("document_id");

--> statement-breakpoint

CREATE UNIQUE INDEX "knowledge_chunks_document_chunk_idx"
ON "knowledge_chunks" USING btree (
    "document_id",
    "chunk_index"
);
