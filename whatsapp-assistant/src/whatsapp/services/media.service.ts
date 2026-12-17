
import {
  downloadMediaMessage,
  normalizeMessageContent,
  type WAMessage,
  type WASocket,
} from "@whiskeysockets/baileys";

import pino from "pino";

import { whatsappConnectionManager } from "../connection/connection.manager.js";
import { normalizeWhatsAppJid } from "../utils/jid.utils.js";

import type { DownloadedWhatsAppMedia } from "../types/whatsapp.types.js";

const logger = pino({
  level: "silent",
});

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_VIDEO_SIZE = 16 * 1024 * 1024;
const MAX_AUDIO_SIZE = 16 * 1024 * 1024;
const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024;

const DOWNLOAD_TIMEOUT_MS = 15_000;
const MAX_GALLERY_IMAGES = 10;

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

interface DownloadedUrlMedia {
  buffer: Buffer;
  mimetype: string;
}

type IncomingMediaKind =
  | "image"
  | "video"
  | "audio"
  | "document"
  | "sticker";

function getMaxSizeForMedia(kind: IncomingMediaKind): number {
  switch (kind) {
    case "image":
    case "sticker":
      return MAX_IMAGE_SIZE;

    case "video":
      return MAX_VIDEO_SIZE;

    case "audio":
      return MAX_AUDIO_SIZE;

    case "document":
      return MAX_DOCUMENT_SIZE;
  }
}

function getSafeFilename(fileName: string | null | undefined): string | null {
  if (!fileName) {
    return null;
  }

  const sanitized = fileName
    .replace(/[\/\\]/g, "_")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim();

  return sanitized.length > 0 ? sanitized.slice(0, 255) : null;
}

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  errorMessage: string,
): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => {
          reject(new Error(errorMessage));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timeout) {
      clearTimeout(timeout);
    }
  }
}

export class WhatsAppMediaService {
  private getSocket(): WASocket {
    const socket = whatsappConnectionManager.getSocket();

    if (!socket || whatsappConnectionManager.getStatus() !== "connected") {
      throw new Error("WhatsApp is not connected.");
    }

    return socket;
  }

  /**
   * Downloads a remote HTTPS media resource with:
   * - HTTPS-only URL validation
   * - Redirect rejection
   * - MIME validation
   * - Content-length validation
   * - Streaming size enforcement
   * - Request timeout
   */
  private async downloadFromUrl(
    url: string,
    allowedMimePrefixes: string[],
    maxSize: number,
  ): Promise<DownloadedUrlMedia> {
    let parsedUrl: URL;

    try {
      parsedUrl = new URL(url);
    } catch {
      throw new Error("Invalid media URL.");
    }

    if (parsedUrl.protocol !== "https:") {
      throw new Error("Only HTTPS media URLs are supported.");
    }

    if (parsedUrl.username || parsedUrl.password) {
      throw new Error("Media URLs must not contain embedded credentials.");
    }

    const response = await fetch(parsedUrl, {
      method: "GET",
      redirect: "error",
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(`Media download failed with HTTP ${response.status}.`);
    }

    const contentType = response.headers.get("content-type") ?? "";

    const mimetype = (contentType.split(";")[0] ?? "")
      .trim()
      .toLowerCase();

    const isAllowedMime = allowedMimePrefixes.some((prefix) =>
      mimetype.startsWith(prefix),
    );

    if (!isAllowedMime) {
      throw new Error(
        `Unsupported media content type: ${mimetype || "unknown"}.`,
      );
    }

    const contentLengthHeader = response.headers.get("content-length");

    if (contentLengthHeader !== null) {
      const contentLength = Number(contentLengthHeader);

      if (
        !Number.isSafeInteger(contentLength) ||
        contentLength < 0
      ) {
        throw new Error("Invalid media content length.");
      }

      if (contentLength > maxSize) {
        throw new Error("Media exceeds the allowed download size.");
      }
    }

    if (!response.body) {
      throw new Error("Media server returned an empty response body.");
    }

    const reader = response.body.getReader();
    const chunks: Buffer[] = [];
    let totalSize = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        if (!value || value.length === 0) {
          continue;
        }

        totalSize += value.length;

        if (totalSize > maxSize) {
          await reader.cancel();
          throw new Error("Media exceeds the allowed download size.");
        }

        chunks.push(Buffer.from(value));
      }
    } catch (error) {
      try {
        await reader.cancel();
      } catch {
        // The stream may already be closed.
      }

      throw error;
    } finally {
      reader.releaseLock();
    }

    if (totalSize === 0) {
      throw new Error("Downloaded media is empty.");
    }

    return {
      buffer: Buffer.concat(chunks, totalSize),
      mimetype,
    };
  }

  /**
   * Downloads media received from a WhatsApp customer.
   *
   * Supported incoming types:
   * image, video, audio, document and sticker.
   */
  async downloadMedia(
    message: WAMessage,
  ): Promise<DownloadedWhatsAppMedia> {
    const normalizedMessage = message.message
      ? normalizeMessageContent(message.message)
      : undefined;

    if (!normalizedMessage) {
      throw new Error("Message has no media content.");
    }

    let mediaKind: IncomingMediaKind;
    let content:
      | NonNullable<typeof normalizedMessage.imageMessage>
      | NonNullable<typeof normalizedMessage.videoMessage>
      | NonNullable<typeof normalizedMessage.audioMessage>
      | NonNullable<typeof normalizedMessage.documentMessage>
      | NonNullable<typeof normalizedMessage.stickerMessage>;

    if (normalizedMessage.imageMessage) {
      mediaKind = "image";
      content = normalizedMessage.imageMessage;
    } else if (normalizedMessage.videoMessage) {
      mediaKind = "video";
      content = normalizedMessage.videoMessage;
    } else if (normalizedMessage.audioMessage) {
      mediaKind = "audio";
      content = normalizedMessage.audioMessage;
    } else if (normalizedMessage.documentMessage) {
      mediaKind = "document";
      content = normalizedMessage.documentMessage;
    } else if (normalizedMessage.stickerMessage) {
      mediaKind = "sticker";
      content = normalizedMessage.stickerMessage;
    } else {
      throw new Error("Unsupported WhatsApp media type.");
    }

    const maxSize = getMaxSizeForMedia(mediaKind);

    const downloadPromise = downloadMediaMessage(
      message,
      "buffer",
      {},
      {
        logger,
        reuploadRequest: async (failedMessage) => {
          return this.getSocket().updateMediaMessage(failedMessage);
        },
      },
    );

    const downloadedBuffer = await withTimeout(
      downloadPromise,
      DOWNLOAD_TIMEOUT_MS,
      "Incoming media download timed out.",
    );

    const buffer = Buffer.from(downloadedBuffer);

    if (buffer.length === 0) {
      throw new Error("Received media is empty.");
    }

    if (buffer.length > maxSize) {
      throw new Error("Received media exceeds the allowed size.");
    }

    const mimetype = (
      content.mimetype ?? "application/octet-stream"
    )
      .split(";")[0]
      ?.trim()
      .toLowerCase() || "application/octet-stream";

    const fileName =
      "fileName" in content
        ? getSafeFilename(content.fileName)
        : null;

    return {
      buffer,
      mimetype,
      fileName,
      size: buffer.length,
    };
  }

  /**
   * Sends an already downloaded image.
   */
  async sendImage(
    recipient: string,
    image: Buffer,
    caption?: string,
  ): Promise<void> {
    if (image.length === 0) {
      throw new Error("Image cannot be empty.");
    }

    if (image.length > MAX_IMAGE_SIZE) {
      throw new Error("Image exceeds the 5 MB application limit.");
    }

    const socket = this.getSocket();
    const remoteJid = normalizeWhatsAppJid(recipient);

    await socket.sendMessage(remoteJid, {
      image,
      ...(caption ? { caption } : {}),
    });
  }

  /**
   * Downloads and sends an image from an HTTPS URL.
   */
  async sendImageFromUrl(
    recipient: string,
    url: string,
    caption?: string,
  ): Promise<void> {
    const { buffer, mimetype } = await this.downloadFromUrl(
      url,
      ["image/"],
      MAX_IMAGE_SIZE,
    );

    if (!ALLOWED_IMAGE_TYPES.has(mimetype)) {
      throw new Error("Unsupported image format.");
    }

    await this.sendImage(recipient, buffer, caption);
  }

  /**
   * Sends a template thumbnail.
   */
  async sendThumbnailFromUrl(
    recipient: string,
    url: string,
    caption?: string,
  ): Promise<void> {
    await this.sendImageFromUrl(recipient, url, caption);
  }

  /**
   * Sends multiple gallery images individually.
   */
  async sendImageGalleryFromUrls(
    recipient: string,
    urls: string[],
    captionPrefix?: string,
  ): Promise<void> {
    if (urls.length === 0) {
      return;
    }

    if (urls.length > MAX_GALLERY_IMAGES) {
      throw new Error(
        `Gallery cannot contain more than ${MAX_GALLERY_IMAGES} images.`,
      );
    }

    for (const [index, url] of urls.entries()) {
      const caption = captionPrefix
        ? `${captionPrefix} (${index + 1}/${urls.length})`
        : undefined;

      await this.sendImageFromUrl(recipient, url, caption);
    }
  }

  /**
   * Downloads and sends a video.
   */
  async sendVideoFromUrl(
    recipient: string,
    url: string,
    caption?: string,
  ): Promise<void> {
    const { buffer, mimetype } = await this.downloadFromUrl(
      url,
      ["video/"],
      MAX_VIDEO_SIZE,
    );

    const socket = this.getSocket();
    const remoteJid = normalizeWhatsAppJid(recipient);

    await socket.sendMessage(remoteJid, {
      video: buffer,
      mimetype,
      ...(caption ? { caption } : {}),
    });
  }

  /**
   * Downloads and sends audio.
   */
  async sendAudioFromUrl(
    recipient: string,
    url: string,
    mimetype?: string,
  ): Promise<void> {
    const downloaded = await this.downloadFromUrl(
      url,
      ["audio/"],
      MAX_AUDIO_SIZE,
    );

    const finalMimetype = mimetype ?? downloaded.mimetype;

    if (!finalMimetype.toLowerCase().startsWith("audio/")) {
      throw new Error("Invalid audio MIME type.");
    }

    const socket = this.getSocket();
    const remoteJid = normalizeWhatsAppJid(recipient);

    await socket.sendMessage(remoteJid, {
      audio: downloaded.buffer,
      mimetype: finalMimetype,
      ptt: false,
    });
  }

  /**
   * Sends an already downloaded document.
   */
  async sendDocument(
    recipient: string,
    document: Buffer,
    fileName: string,
    mimetype: string,
  ): Promise<void> {
    if (document.length === 0) {
      throw new Error("Document cannot be empty.");
    }

    if (document.length > MAX_DOCUMENT_SIZE) {
      throw new Error("Document exceeds the 10 MB application limit.");
    }

    if (!fileName.trim()) {
      throw new Error("Document filename is required.");
    }

    if (!mimetype.trim()) {
      throw new Error("Document MIME type is required.");
    }

    const socket = this.getSocket();
    const remoteJid = normalizeWhatsAppJid(recipient);

    await socket.sendMessage(remoteJid, {
      document,
      fileName: getSafeFilename(fileName) ?? "document",
      mimetype,
    });
  }

  /**
   * Downloads and sends a document from an HTTPS URL.
   *
   * Supports application/* and text/* document MIME types.
   */
  async sendDocumentFromUrl(
    recipient: string,
    url: string,
    fileName: string,
    mimetype: string,
  ): Promise<void> {
    if (!fileName.trim()) {
      throw new Error("Document filename is required.");
    }

    if (!mimetype.trim()) {
      throw new Error("Document MIME type is required.");
    }

    const normalizedMime = mimetype
      .split(";")[0]
      ?.trim()
      .toLowerCase();

    if (
      !normalizedMime ||
      !(
        normalizedMime.startsWith("application/") ||
        normalizedMime.startsWith("text/")
      )
    ) {
      throw new Error("Unsupported document MIME type.");
    }

    const downloaded = await this.downloadFromUrl(
      url,
      ["application/", "text/"],
      MAX_DOCUMENT_SIZE,
    );

    await this.sendDocument(
      recipient,
      downloaded.buffer,
      fileName,
      downloaded.mimetype,
    );
  }
}

export const whatsappMediaService = new WhatsAppMediaService();
