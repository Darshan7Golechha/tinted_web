import sanitizeHtml from "sanitize-html";

/**
 * Sanitize user-provided text input.
 * Strips HTML tags, scripts, trims whitespace, normalizes unicode.
 */
export function sanitizeText(input: string): string {
  return sanitizeHtml(input, {
    allowedTags: [],
    allowedAttributes: {},
  })
    .trim()
    .normalize("NFC");
}

/**
 * Sanitize rich text (product descriptions).
 * Allows limited formatting tags only.
 */
export function sanitizeRichText(input: string): string {
  return sanitizeHtml(input, {
    allowedTags: ["b", "strong", "i", "em", "br", "p", "ul", "ol", "li"],
    allowedAttributes: {},
  })
    .trim()
    .normalize("NFC");
}

/**
 * Validate file MIME type against allowed types.
 */
export function isAllowedMimeType(
  mimeType: string,
  allowed: string[],
): boolean {
  return allowed.includes(mimeType.toLowerCase());
}

/** Allowed image MIME types. */
export const IMAGE_MIME_TYPES = ["image/jpeg", "image/png"];

/** Allowed video MIME types. */
export const VIDEO_MIME_TYPES = ["video/mp4", "video/quicktime"];

/** Allowed document MIME types. */
export const PDF_MIME_TYPES = ["application/pdf"];

/** File size limits in bytes. */
export const FILE_SIZE_LIMITS = {
  avatar: 5 * 1024 * 1024, // 5MB
  productImage: 10 * 1024 * 1024, // 10MB
  productVideo: 100 * 1024 * 1024, // 100MB
  catalogPdf: 20 * 1024 * 1024, // 20MB
  chatImage: 10 * 1024 * 1024, // 10MB
  chatVideo: 50 * 1024 * 1024, // 50MB
  chatPdf: 20 * 1024 * 1024, // 20MB
  reviewImage: 5 * 1024 * 1024, // 5MB
  returnImage: 5 * 1024 * 1024, // 5MB
  coverPhoto: 10 * 1024 * 1024, // 10MB
} as const;
