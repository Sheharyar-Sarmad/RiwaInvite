import { type WAMessage } from "@whiskeysockets/baileys";
import type { DownloadedWhatsAppMedia } from "../types/whatsapp.types.js";
export declare class WhatsAppMediaService {
    private getSocket;
    /**
     * Downloads a remote HTTPS media resource with:
     * - HTTPS-only URL validation
     * - Redirect rejection
     * - MIME validation
     * - Content-length validation
     * - Streaming size enforcement
     * - Request timeout
     */
    private downloadFromUrl;
    /**
     * Downloads media received from a WhatsApp customer.
     *
     * Supported incoming types:
     * image, video, audio, document and sticker.
     */
    downloadMedia(message: WAMessage): Promise<DownloadedWhatsAppMedia>;
    /**
     * Sends an already downloaded image.
     */
    sendImage(recipient: string, image: Buffer, caption?: string): Promise<void>;
    /**
     * Downloads and sends an image from an HTTPS URL.
     */
    sendImageFromUrl(recipient: string, url: string, caption?: string): Promise<void>;
    /**
     * Sends a template thumbnail.
     */
    sendThumbnailFromUrl(recipient: string, url: string, caption?: string): Promise<void>;
    /**
     * Sends multiple gallery images individually.
     */
    sendImageGalleryFromUrls(recipient: string, urls: string[], captionPrefix?: string): Promise<void>;
    /**
     * Downloads and sends a video.
     */
    sendVideoFromUrl(recipient: string, url: string, caption?: string): Promise<void>;
    /**
     * Downloads and sends audio.
     */
    sendAudioFromUrl(recipient: string, url: string, mimetype?: string): Promise<void>;
    /**
     * Sends an already downloaded document.
     */
    sendDocument(recipient: string, document: Buffer, fileName: string, mimetype: string): Promise<void>;
    /**
     * Downloads and sends a document from an HTTPS URL.
     *
     * Supports application/* and text/* document MIME types.
     */
    sendDocumentFromUrl(recipient: string, url: string, fileName: string, mimetype: string): Promise<void>;
}
export declare const whatsappMediaService: WhatsAppMediaService;
