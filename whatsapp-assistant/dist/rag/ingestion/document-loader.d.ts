export interface LoadedPage {
    pageNumber: number;
    content: string;
}
export interface LoadedDocument {
    title: string;
    source: string;
    content: string;
    pages: LoadedPage[];
    extension: ".pdf";
    pageCount: number;
    fileSize: number;
    lastModified: string;
}
declare class DocumentLoader {
    load(filePath: string): Promise<LoadedDocument>;
}
export declare const documentLoader: DocumentLoader;
export {};
