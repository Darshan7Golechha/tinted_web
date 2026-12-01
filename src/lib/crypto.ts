import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16;
const SALT_LENGTH = 64;
const TAG_LENGTH = 16;

/**
 * Encrypts sensitive KYC data using AES-256-GCM.
 * Format: salt:iv:authTag:ciphertext
 */
export function kycEncrypt(text: string): string {
  const salt = crypto.randomBytes(SALT_LENGTH);
  const key = getEncryptionKey(salt);
  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [
    salt.toString("hex"),
    iv.toString("hex"),
    tag.toString("hex"),
    encrypted.toString("hex"),
  ].join(":");
}

/**
 * Decrypts sensitive KYC data.
 */
export function kycDecrypt(encryptedData: string): string {
  const [saltHex, ivHex, tagHex, ciphertextHex] = encryptedData.split(":");

  if (!saltHex || !ivHex || !tagHex || !ciphertextHex) {
    throw new Error("Invalid encrypted data format");
  }

  const salt = Buffer.from(saltHex, "hex");
  
  // Try decrypting with per-ciphertext salt key
  try {
    return decryptWithKey(getEncryptionKey(salt), ivHex, tagHex, ciphertextHex);
  } catch {
    // Legacy fallback for records encrypted prior to salt passing fix
    return decryptWithKey(getEncryptionKey(), ivHex, tagHex, ciphertextHex);
  }
}

function decryptWithKey(key: Buffer, ivHex: string, tagHex: string, ciphertextHex: string): string {
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(ciphertextHex, "hex")),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

function getEncryptionKey(salt?: Buffer): Buffer {
  const secret = process.env.KYC_ENCRYPTION_KEY;
  const saltParam = salt && salt.length > 0 ? salt : "tinted-kyc-salt";
  
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("KYC_ENCRYPTION_KEY is not set in production");
    }
    // Fallback for development — do not use in production!
    return crypto.scryptSync("dev-secret-do-not-use", saltParam, 32);
  }
  return crypto.scryptSync(secret, saltParam, 32);
}
