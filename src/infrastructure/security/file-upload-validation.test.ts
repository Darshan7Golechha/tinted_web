import { describe, it, expect } from "vitest";
import { detectRealMimeType } from "./file-validation";

describe("File Upload Content & Magic Byte Validation Tests", () => {
  it("should REJECT disguised executable file content renamed to .jpg (Windows MZ executable header)", () => {
    // Binary buffer starting with 'MZ' executable signature
    const exeBuffer = Buffer.from([0x4D, 0x5A, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00, 0xFF, 0xFF]);
    const detected = detectRealMimeType(exeBuffer);
    expect(detected).toBeNull();
  });

  it("should REJECT disguised shell script content renamed to .png (#!/bin/bash header)", () => {
    const scriptBuffer = Buffer.from("#!/bin/bash\necho 'hacked'\n", "utf8");
    const detected = detectRealMimeType(scriptBuffer);
    expect(detected).toBeNull();
  });

  it("should REJECT disguised HTML/JS payload renamed to .pdf", () => {
    const htmlBuffer = Buffer.from("<script>alert('xss')</script>", "utf8");
    const detected = detectRealMimeType(htmlBuffer);
    expect(detected).toBeNull();
  });

  it("should CONFIRM legitimate JPEG file magic bytes (FF D8 FF)", () => {
    const jpegBuffer = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00]);
    const detected = detectRealMimeType(jpegBuffer);
    expect(detected).toBe("image/jpeg");
  });

  it("should CONFIRM legitimate PNG file magic bytes (89 50 4E 47)", () => {
    const pngBuffer = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48]);
    const detected = detectRealMimeType(pngBuffer);
    expect(detected).toBe("image/png");
  });

  it("should CONFIRM legitimate PDF file magic bytes (%PDF)", () => {
    const pdfBuffer = Buffer.from("%PDF-1.4\n%...\n", "utf8");
    const detected = detectRealMimeType(pdfBuffer);
    expect(detected).toBe("application/pdf");
  });

  it("should CONFIRM legitimate WebP file magic bytes (RIFF....WEBP)", () => {
    const webpHeader = Buffer.from([
      0x52, 0x49, 0x46, 0x46, // RIFF
      0x20, 0x00, 0x00, 0x00, // Size
      0x57, 0x45, 0x42, 0x50, // WEBP
      0x56, 0x50, 0x38, 0x20  // VP8
    ]);
    const detected = detectRealMimeType(webpHeader);
    expect(detected).toBe("image/webp");
  });
});
