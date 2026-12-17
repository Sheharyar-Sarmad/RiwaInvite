
import { embeddingModel } from "../ai/models/embedding.model.js";
import { knowledgeRepository } from "../database/repositories/knowledge.repository.js";

class KnowledgeService {
    async searchKnowledge(question: string) {
        const normalizedQuestion = question.trim();

        if (!normalizedQuestion) {
            throw new Error("Search question cannot be empty.");
        }

        // Generate an embedding for the user's question.
        const queryEmbedding =
            await embeddingModel.generateEmbedding(normalizedQuestion);

        // Retrieve the most relevant knowledge chunks.
        const results = await knowledgeRepository.searchSimilarChunks(
            queryEmbedding,
            {
                limit: 5,
                minSimilarity: 0.35,
            }
        );

        return {
            success: true,
            query: normalizedQuestion,
            count: results.length,
            results,
        };
    }
}

export const knowledgeService = new KnowledgeService();