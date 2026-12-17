export type ChunkType = "section" | "faq" | "continuation";
export interface TextChunk {
    content: string;
    chunkIndex: number;
    section: string | null;
    heading: string;
    parentHeading: string | null;
    chunkType: ChunkType;
    pageStart: number;
    pageEnd: number;
}
export interface ChunkingOptions {
    chunkSize?: number;
    chunkOverlap?: number;
}
export interface ChunkSourcePage {
    pageNumber: number;
    content: string;
}
declare class TextChunker {
    split(pages: ChunkSourcePage[], options?: ChunkingOptions): TextChunk[];
    private splitBlock;
}
export declare const textChunker: TextChunker;
export {};
