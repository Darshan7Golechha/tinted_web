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
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const salt = crypto.randomBytes(SALT_LENGTH);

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
  const key = getEncryptionKey();
  const [salt, iv, tag, ciphertext] = encryptedData.split(":");

  if (!salt || !iv || !tag || !ciphertext) {
    throw new Error("Invalid encrypted data format");
  }

  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(iv, "hex")
  );
  decipher.setAuthTag(Buffer.from(tag, "hex"));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(ciphertext, "hex")),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

function getEncryptionKey(): Buffer {
  const secret = process.env.KYC_ENCRYPTION_KEY;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("KYC_ENCRYPTION_KEY is not set in production");
    }
    // Fallback for development — do not use in production!
    return crypto.scryptSync("dev-secret-do-not-use", "salt", 32);
  }
  return crypto.scryptSync(secret, "tinted-kyc-salt", 32);
}
