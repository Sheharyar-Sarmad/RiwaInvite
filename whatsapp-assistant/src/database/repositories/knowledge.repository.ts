import {
  and,
  cosineDistance,
  desc,
  eq,
  gt,
  isNotNull,
  sql,
  type SQL,
} from "drizzle-orm";

import { db } from "../database.js";
import { knowledgeDocuments, knowledgeChunks } from "../schema/index.js";

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const EMBEDDING_DIMENSIONS = 384;
const INSERT_BATCH_SIZE = 100;
const DEFAULT_SEARCH_LIMIT = 5;
const MAX_SEARCH_LIMIT = 50;

// --------------------------------------------------
// TYPES
// --------------------------------------------------

export type RetrievalMode = "customer" | "staging";

export interface CreateKnowledgeDocumentInput {
  documentKey: string;
  title: string;
  source?: string | null;
  contentHash: string;
  version: string;
  visibility: "customer" | "assistant_policy" | "internal";
  approvalStatus: "draft" | "approved" | "rejected";
  active?: boolean;
  checkedOn?: string | null;
  metadata?: Record<string, unknown>;
}

export interface CreateKnowledgeChunkInput {
  documentId: string;
  chunkIndex: number;
  content: string;
  embedding: number[];
  metadata?: Record<string, unknown>;
}

export interface KnowledgeSearchOptions {
  limit?: number;
  minSimilarity?: number;
  mode?: RetrievalMode;
}

export interface SparseSearchOptions {
  limit?: number;
  mode?: RetrievalMode;
}

export interface DenseSearchResult {
  id: string;
  documentId: string;
  chunkIndex: number;
  content: string;
  metadata: Record<string, unknown>;
  documentTitle: string;
  documentKey: string;
  documentVersion: string;
  similarity: number;
}

export interface SparseSearchResult {
  id: string;
  documentId: string;
  chunkIndex: number;
  content: string;
  metadata: Record<string, unknown>;
  documentTitle: string;
  documentKey: string;
  documentVersion: string;
  lexicalScore: number;
}

// --------------------------------------------------
// VALIDATION HELPERS
// --------------------------------------------------

function validateEmbedding(embedding: number[]): void {
  if (
    embedding.length !== EMBEDDING_DIMENSIONS ||
    !embedding.every(Number.isFinite)
  ) {
    throw new Error(
      `Embedding must contain exactly ${EMBEDDING_DIMENSIONS} finite dimensions.`,
    );
  }
}

function validateSearchLimit(limit?: number): number {
  const requestedLimit = limit ?? DEFAULT_SEARCH_LIMIT;

  if (!Number.isInteger(requestedLimit) || requestedLimit <= 0) {
    throw new Error("Search limit must be a positive integer.");
  }

  return Math.min(requestedLimit, MAX_SEARCH_LIMIT);
}

function validateRetrievalMode(mode: RetrievalMode | undefined): RetrievalMode {
  return mode ?? "customer";
}

// --------------------------------------------------
// ACCESS CONTROL CONDITIONS
// --------------------------------------------------

function getRetrievalConditions(mode: RetrievalMode): SQL[] {
  const conditions: SQL[] = [eq(knowledgeDocuments.visibility, "customer")];

  if (mode === "customer") {
    conditions.push(
      eq(knowledgeDocuments.approvalStatus, "approved"),
      eq(knowledgeDocuments.active, true),
    );
  }

  return conditions;
}

// --------------------------------------------------
// KNOWLEDGE REPOSITORY
// --------------------------------------------------

class KnowledgeRepository {
  // ----------------------------------------------
  // CREATE DOCUMENT
  // ----------------------------------------------

  async createDocument(input: CreateKnowledgeDocumentInput) {
    if (!input.documentKey.trim()) {
      throw new Error("Document key cannot be empty.");
    }

    if (!input.title.trim()) {
      throw new Error("Document title cannot be empty.");
    }

    if (!input.contentHash.trim()) {
      throw new Error("Document content hash cannot be empty.");
    }

    if (!input.version.trim()) {
      throw new Error("Document version cannot be empty.");
    }

    const [document] = await db
      .insert(knowledgeDocuments)
      .values({
        documentKey: input.documentKey,
        title: input.title,
        source: input.source ?? null,
        contentHash: input.contentHash,
        version: input.version,
        visibility: input.visibility,
        approvalStatus: input.approvalStatus,
        active: input.active ?? false,
        checkedOn: input.checkedOn ?? null,
        metadata: input.metadata ?? {},
      })
      .returning();

    return document ?? null;
  }

  // ----------------------------------------------
  // CREATE CHUNKS
  // ----------------------------------------------

  async createChunks(inputs: CreateKnowledgeChunkInput[]) {
    if (inputs.length === 0) {
      return [];
    }

    const values = inputs.map((input) => {
      if (!input.documentId.trim()) {
        throw new Error(`Chunk ${input.chunkIndex} has no document ID.`);
      }

      if (!Number.isInteger(input.chunkIndex) || input.chunkIndex < 0) {
        throw new Error("Chunk index must be a non-negative integer.");
      }

      if (!input.content.trim()) {
        throw new Error(`Chunk ${input.chunkIndex} cannot be empty.`);
      }

      validateEmbedding(input.embedding);

      return {
        documentId: input.documentId,
        chunkIndex: input.chunkIndex,
        content: input.content,
        embedding: input.embedding,
        metadata: input.metadata ?? {},
      };
    });

    const indexes = values.map((value) => value.chunkIndex);

    if (new Set(indexes).size !== indexes.length) {
      throw new Error("Duplicate chunk indexes were supplied.");
    }

    const insertedChunks = [];

    for (let start = 0; start < values.length; start += INSERT_BATCH_SIZE) {
      const batch = values.slice(start, start + INSERT_BATCH_SIZE);

      const inserted = await db
        .insert(knowledgeChunks)
        .values(batch)
        .returning();

      insertedChunks.push(...inserted);
    }

    return insertedChunks;
  }

  // ----------------------------------------------
  // FIND DOCUMENT BY CONTENT HASH
  // ----------------------------------------------

  async findDocumentByHash(contentHash: string) {
    const [document] = await db
      .select()
      .from(knowledgeDocuments)
      .where(eq(knowledgeDocuments.contentHash, contentHash))
      .limit(1);

    return document ?? null;
  }

  // ----------------------------------------------
  // DENSE RETRIEVAL
  // ----------------------------------------------

  async searchDenseChunks(
    queryEmbedding: number[],
    options: KnowledgeSearchOptions = {},
  ): Promise<DenseSearchResult[]> {
    validateEmbedding(queryEmbedding);

    const limit = validateSearchLimit(options.limit);
    const mode = validateRetrievalMode(options.mode);

    if (
      options.minSimilarity !== undefined &&
      (!Number.isFinite(options.minSimilarity) ||
        options.minSimilarity < -1 ||
        options.minSimilarity > 1)
    ) {
      throw new Error("Minimum similarity must be between -1 and 1.");
    }

    const distance = cosineDistance(knowledgeChunks.embedding, queryEmbedding);

    const similarity = sql<number>`1 - (${distance})`;

    const conditions = getRetrievalConditions(mode);

    conditions.push(isNotNull(knowledgeChunks.embedding));

    if (options.minSimilarity !== undefined) {
      conditions.push(gt(similarity, options.minSimilarity));
    }

    return db
      .select({
        id: knowledgeChunks.id,
        documentId: knowledgeChunks.documentId,
        chunkIndex: knowledgeChunks.chunkIndex,
        content: knowledgeChunks.content,
        metadata: knowledgeChunks.metadata,

        documentTitle: knowledgeDocuments.title,
        documentKey: knowledgeDocuments.documentKey,
        documentVersion: knowledgeDocuments.version,

        similarity,
      })
      .from(knowledgeChunks)
      .innerJoin(
        knowledgeDocuments,
        eq(knowledgeChunks.documentId, knowledgeDocuments.id),
      )
      .where(and(...conditions))
      .orderBy(distance)
      .limit(limit);
  }

  // ----------------------------------------------
  // SPARSE RETRIEVAL
  // ----------------------------------------------

  async searchSparseChunks(
    query: string,
    options: SparseSearchOptions = {},
  ): Promise<SparseSearchResult[]> {
    const normalizedQuery = query.trim();

    if (!normalizedQuery) {
      throw new Error("Sparse search query cannot be empty.");
    }

    if (normalizedQuery.length > 2000) {
      throw new Error("Sparse search query exceeds 2000 characters.");
    }

    const limit = validateSearchLimit(options.limit);
    const mode = validateRetrievalMode(options.mode);

    // Extract plain English search terms.
    // This prevents user input from becoming search syntax.
    const terms = normalizedQuery.match(/[a-z0-9]+/gi) ?? [];

    const uniqueTerms = [...new Set(terms.map((term) => term.toLowerCase()))];

    if (uniqueTerms.length === 0) {
      return [];
    }

    // Build OR-based web search input.
    // Example:
    // refund OR cancellation OR policy
    const orQuery = uniqueTerms.join(" OR ");

    // PostgreSQL converts terms into normalized English lexemes.
    // Stopwords are handled by the English text-search configuration.
    const searchVector = sql`
        to_tsvector(
            'english',
            ${knowledgeChunks.content}
        )
    `;

    const searchQuery = sql`
        websearch_to_tsquery(
            'english',
            ${orQuery}
        )
    `;

    const lexicalScore = sql<number>`
        ts_rank_cd(
            ${searchVector},
            ${searchQuery}
        )
    `;

    const conditions = getRetrievalConditions(mode);

    conditions.push(sql`${searchVector} @@ ${searchQuery}`);

    return db
      .select({
        id: knowledgeChunks.id,
        documentId: knowledgeChunks.documentId,
        chunkIndex: knowledgeChunks.chunkIndex,
        content: knowledgeChunks.content,
        metadata: knowledgeChunks.metadata,

        documentTitle: knowledgeDocuments.title,
        documentKey: knowledgeDocuments.documentKey,
        documentVersion: knowledgeDocuments.version,

        lexicalScore,
      })
      .from(knowledgeChunks)
      .innerJoin(
        knowledgeDocuments,
        eq(knowledgeChunks.documentId, knowledgeDocuments.id),
      )
      .where(and(...conditions))
      .orderBy(desc(lexicalScore))
      .limit(limit);
  }

  // ----------------------------------------------
  // BACKWARD-COMPATIBLE DENSE SEARCH
  // ----------------------------------------------

  async searchSimilarChunks(
    queryEmbedding: number[],
    options: KnowledgeSearchOptions = {},
  ) {
    return this.searchDenseChunks(queryEmbedding, options);
  }

  // ----------------------------------------------
  // DELETE DOCUMENT
  // ----------------------------------------------

  async deleteDocument(documentId: string) {
    const [deletedDocument] = await db
      .delete(knowledgeDocuments)
      .where(eq(knowledgeDocuments.id, documentId))
      .returning({
        id: knowledgeDocuments.id,
      });

    return deletedDocument ?? null;
  }

  // ----------------------------------------------
  // DELETE DOCUMENT BY HASH
  // ----------------------------------------------

  async deleteDocumentByHash(contentHash: string) {
    const [deletedDocument] = await db
      .delete(knowledgeDocuments)
      .where(eq(knowledgeDocuments.contentHash, contentHash))
      .returning({
        id: knowledgeDocuments.id,
      });

    return deletedDocument ?? null;
  }

  // ----------------------------------------------
  // GET DOCUMENT CHUNKS
  // ----------------------------------------------

  async getDocumentChunks(documentId: string) {
    return db
      .select()
      .from(knowledgeChunks)
      .where(eq(knowledgeChunks.documentId, documentId))
      .orderBy(knowledgeChunks.chunkIndex);
  }
}

export const knowledgeRepository = new KnowledgeRepository();
