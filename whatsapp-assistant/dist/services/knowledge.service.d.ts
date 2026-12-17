declare class KnowledgeService {
    searchKnowledge(question: string): Promise<{
        success: boolean;
        query: string;
        count: number;
        results: import("../database/repositories/knowledge.repository.js").DenseSearchResult[];
    }>;
}
export declare const knowledgeService: KnowledgeService;
export {};
