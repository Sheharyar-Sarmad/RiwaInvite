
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

interface SourceLine {
    text: string;
    pageNumber: number;
}

interface SectionBlock {
    lines: SourceLine[];
    section: string | null;
    heading: string;
    parentHeading: string | null;
    chunkType: ChunkType;
}

interface GeneratedPart {
    content: string;
    pageStart: number;
    pageEnd: number;
}

class TextChunker {
    split(
        pages: ChunkSourcePage[],
        options: ChunkingOptions = {},
    ): TextChunk[] {
        const chunkSize = options.chunkSize ?? 900;
        const chunkOverlap = options.chunkOverlap ?? 0;

        if (!Array.isArray(pages) || pages.length === 0) {
            return [];
        }

        if (
            !Number.isInteger(chunkSize) ||
            chunkSize <= 0 ||
            !Number.isInteger(chunkOverlap) ||
            chunkOverlap < 0 ||
            chunkOverlap >= chunkSize
        ) {
            throw new Error("Invalid chunking configuration.");
        }

        const blocks: SectionBlock[] = [];

        let parentHeading: string | null = null;
        let currentSection: string | null = null;
        let currentHeading = "";
        let currentType: ChunkType = "section";
        let currentLines: SourceLine[] = [];

        const flush = () => {
            const meaningfulLines = currentLines.filter(
                (line) => line.text.trim().length > 0,
            );

            if (meaningfulLines.length > 0) {
                blocks.push({
                    lines: meaningfulLines,
                    section: currentSection,
                    heading: currentHeading,
                    parentHeading,
                    chunkType: currentType,
                });
            }

            currentLines = [];
        };

        const normalizedPages = [...pages].sort(
            (a, b) => a.pageNumber - b.pageNumber,
        );

        for (const page of normalizedPages) {
            if (
                !Number.isInteger(page.pageNumber) ||
                page.pageNumber <= 0
            ) {
                throw new Error("Invalid source page number.");
            }

            const lines = page.content
                .replace(/\r\n/g, "\n")
                .replace(/\r/g, "\n")
                .replace(/\u0000/g, "")
                .split("\n")
                .map((line) => line.trim());

            for (const line of lines) {
                if (!line) {
                    if (currentLines.length > 0) {
                        currentLines.push({
                            text: "",
                            pageNumber: page.pageNumber,
                        });
                    }

                    continue;
                }

                // Remove repeated PDF headers and footers.
                if (
                    /^Customer Knowledge Base\s*\|/i.test(line) ||
                    /^Last updated\s+/i.test(line) ||
                    /^Page\s+\d+$/i.test(line) ||
                    /^RiwaInvite\s*$/i.test(line) ||
                    /^Customer Knowledge Base\s*$/i.test(line)
                ) {
                    continue;
                }

                // Main headings: "1 Company overview".
                // This deliberately excludes numbered contents rows.
                const parentMatch = line.match(
                    /^([1-9])\s+([A-Za-z][^\n]*)$/,
                );

                if (parentMatch) {
                    flush();

                    parentHeading = `${parentMatch[1]} ${parentMatch[2]}`;
                    currentSection = null;
                    currentHeading = parentHeading;
                    currentType = "section";

                    continue;
                }

                // Subsections: "1.1 What RiwaInvite is".
                const sectionMatch = line.match(
                    /^(\d{1,2}\.\d{1,2})\s+(.+)$/,
                );

                if (sectionMatch) {
                    flush();

                    currentSection = sectionMatch[1]!;
                    currentHeading = sectionMatch[2]!;
                    currentType = "section";

                    continue;
                }

                // FAQ questions: "Q1. What is RiwaInvite?"
                const faqMatch = line.match(
                    /^Q(\d{1,2})\.\s*(.+)$/i,
                );

                if (faqMatch) {
                    flush();

                    currentHeading =
                        `Q${faqMatch[1]}. ${faqMatch[2]}`;

                    currentType = "faq";

                    continue;
                }

                // Ignore cover and contents before the first
                // actual main heading.
                if (!parentHeading) {
                    continue;
                }

                currentLines.push({
                    text: line,
                    pageNumber: page.pageNumber,
                });
            }
        }

        flush();

        const chunks: TextChunk[] = [];

        for (const block of blocks) {
            const headingPrefix = [
                block.parentHeading,
                block.section
                    ? `${block.section} ${block.heading}`
                    : block.heading,
            ]
                .filter(Boolean)
                .join(" > ");

            const sourceContent = block.lines
                .map((line) => line.text)
                .join("\n")
                .trim();

            const fullContent = `${headingPrefix}\n\n${sourceContent}`;

            const parts = this.splitBlock(
                fullContent,
                block.lines,
                headingPrefix,
                chunkSize,
                chunkOverlap,
            );

            for (let index = 0; index < parts.length; index++) {
                const part = parts[index]!;

                chunks.push({
                    content: part.content,
                    chunkIndex: chunks.length,
                    section: block.section,
                    heading: block.heading,
                    parentHeading: block.parentHeading,
                    chunkType:
                        index === 0
                            ? block.chunkType
                            : "continuation",
                    pageStart: part.pageStart,
                    pageEnd: part.pageEnd,
                });
            }
        }

        return chunks;
    }

    private splitBlock(
        fullContent: string,
        sourceLines: SourceLine[],
        headingPrefix: string,
        chunkSize: number,
        chunkOverlap: number,
    ): GeneratedPart[] {
        if (fullContent.length <= chunkSize) {
            return [
                {
                    content: fullContent,
                    pageStart: sourceLines[0]!.pageNumber,
                    pageEnd:
                        sourceLines[sourceLines.length - 1]!.pageNumber,
                },
            ];
        }

        const parts: GeneratedPart[] = [];

        const headingLength = headingPrefix.length + 2;
        const contentLimit = Math.max(
            100,
            chunkSize - headingLength - 2,
        );

        let currentLines: SourceLine[] = [];
        let currentLength = 0;

        const emit = () => {
            const meaningful = currentLines.filter(
                (line) => line.text.trim().length > 0,
            );

            if (meaningful.length === 0) {
                currentLines = [];
                currentLength = 0;
                return;
            }

            const body = meaningful
                .map((line) => line.text)
                .join("\n");

            parts.push({
                content: `${headingPrefix}\n\n${body}`,
                pageStart: meaningful[0]!.pageNumber,
                pageEnd:
                    meaningful[meaningful.length - 1]!.pageNumber,
            });

            currentLines = [];
            currentLength = 0;
        };

        const addLongLine = (
            line: SourceLine,
        ) => {
            let remaining = line.text;
            let offset = 0;

            while (remaining.length > 0) {
                const available = contentLimit - currentLength;

                if (available <= 0) {
                    emit();
                    continue;
                }

                let take = Math.min(available, remaining.length);

                // Prefer breaking at a word boundary.
                if (take < remaining.length) {
                    const boundary = remaining.lastIndexOf(
                        " ",
                        take,
                    );

                    if (boundary > Math.floor(take * 0.6)) {
                        take = boundary;
                    }
                }

                const piece = remaining.slice(0, take).trim();

                if (piece) {
                    currentLines.push({
                        text: piece,
                        pageNumber: line.pageNumber,
                    });

                    currentLength += piece.length;
                }

                offset += take;
                remaining = remaining.slice(take).trimStart();

                if (remaining.length > 0) {
                    emit();

                    // Overlap is intentionally limited to text
                    // chunks, not entire source paragraphs.
                    if (chunkOverlap > 0 && offset < line.text.length) {
                        const overlapStart = Math.max(
                            0,
                            offset - chunkOverlap,
                        );

                        const overlapText = line.text
                            .slice(overlapStart, offset)
                            .trim();

                        if (overlapText) {
                            currentLines.push({
                                text: overlapText,
                                pageNumber: line.pageNumber,
                            });

                            currentLength = overlapText.length;
                        }
                    }
                }
            }
        };

        for (const line of sourceLines) {
            const text = line.text.trim();

            if (!text) {
                continue;
            }

            const candidateLength =
                currentLength +
                (currentLength > 0 ? 1 : 0) +
                text.length;

            if (candidateLength <= contentLimit) {
                currentLines.push({
                    text,
                    pageNumber: line.pageNumber,
                });

                currentLength = candidateLength;
                continue;
            }

            if (currentLength > 0) {
                emit();
            }

            if (text.length > contentLimit) {
                addLongLine({
                    text,
                    pageNumber: line.pageNumber,
                });
            } else {
                currentLines.push({
                    text,
                    pageNumber: line.pageNumber,
                });

                currentLength = text.length;
            }
        }

        if (currentLines.length > 0) {
            emit();
        }

        return parts;
    }
}

export const textChunker = new TextChunker();
