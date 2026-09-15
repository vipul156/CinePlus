import bcrypt from "bcrypt";
import { createCipheriv, createDecipheriv, createHash, randomBytes, scrypt } from "crypto";
import { promisify } from "util";
import { env } from "@config/env";

const scryptAsync = promisify(scrypt);

/**
 * Encryption result containing encrypted data and initialization vector
 */
export interface EncryptionResult {
  encrypted: string;
  iv: string;
}

// ============================================================================
// Password Hashing (bcrypt with cost factor 12)
// ============================================================================

/**
 * Hashes a password using bcrypt with cost factor 12
 *
 * @param password - Plain text password to hash
 * @returns Hashed password string
 *
 * @example
 * ```typescript
 * const hashedPassword = await hashPassword("mySecurePassword123");
 * // Store hashedPassword in database
 * ```
 */
export const hashPassword = async (password: string): Promise<string> => {
  const rounds = parseInt(env.BCRYPT_ROUNDS, 10);
  return bcrypt.hash(password, rounds);
};

/**
 * Compares a plain text password with a bcrypt hash
 *
 * @param password - Plain text password to verify
 * @param hash - Bcrypt hash to compare against
 * @returns True if password matches hash, false otherwise
 *
 * @example
 * ```typescript
 * const isValid = await comparePassword("myPassword", storedHash);
 * if (isValid) {
 *   console.log("Password is correct");
 * }
 * ```
 */
export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

// ============================================================================
// AES-256 Encryption
// ============================================================================

/**
 * Encrypts sensitive data using AES-256-CBC encryption
 *
 * @param text - Plain text to encrypt
 * @param secret - Encryption secret key (must be at least 32 characters)
 * @returns Object containing encrypted data and initialization vector
 * @throws Error if secret is too short
 *
 * @example
 * ```typescript
 * const result = await encrypt("sensitive data", process.env.ENCRYPTION_KEY);
 * // Store result.encrypted and result.iv in database
 * ```
 */
export const encrypt = async (text: string, secret: string): Promise<EncryptionResult> => {
  if (secret.length < 32) {
    throw new Error("Encryption secret must be at least 32 characters long");
  }

  // Generate a random initialization vector
  const iv = randomBytes(16);

  // Derive a 32-byte key from the secret using scrypt
  const key = (await scryptAsync(secret, "salt", 32)) as Buffer;

  // Create cipher and encrypt
  const cipher = createCipheriv("aes-256-cbc", key, iv);
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");

  return {
    encrypted,
    iv: iv.toString("hex"),
  };
};

/**
 * Decrypts data that was encrypted using AES-256-CBC
 *
 * @param encrypted - Encrypted data in hex format
 * @param iv - Initialization vector in hex format
 * @param secret - Encryption secret key (same as used for encryption)
 * @returns Decrypted plain text
 * @throws Error if decryption fails or secret is invalid
 *
 * @example
 * ```typescript
 * const decrypted = await decrypt(
 *   storedEncrypted,
 *   storedIv,
 *   process.env.ENCRYPTION_KEY
 * );
 * console.log("Original data:", decrypted);
 * ```
 */
export const decrypt = async (encrypted: string, iv: string, secret: string): Promise<string> => {
  if (secret.length < 32) {
    throw new Error("Encryption secret must be at least 32 characters long");
  }

  // Derive the same 32-byte key from the secret
  const key = (await scryptAsync(secret, "salt", 32)) as Buffer;

  // Convert IV from hex to Buffer
  const ivBuffer = Buffer.from(iv, "hex");

  // Create decipher and decrypt
  const decipher = createDecipheriv("aes-256-cbc", key, ivBuffer);
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
};

/**
 * Encrypts an object by converting it to JSON first
 *
 * @param data - Object to encrypt
 * @param secret - Encryption secret key
 * @returns Object containing encrypted data and initialization vector
 *
 * @example
 * ```typescript
 * const result = await encryptObject(
 *   { cardNumber: "1234-5678-9012-3456", cvv: "123" },
 *   process.env.ENCRYPTION_KEY
 * );
 * ```
 */
export const encryptObject = async (data: any, secret: string): Promise<EncryptionResult> => {
  const jsonString = JSON.stringify(data);
  return encrypt(jsonString, secret);
};

/**
 * Decrypts data back into an object
 *
 * @param encrypted - Encrypted data in hex format
 * @param iv - Initialization vector in hex format
 * @param secret - Encryption secret key
 * @returns Decrypted object
 *
 * @example
 * ```typescript
 * const data = await decryptObject(
 *   storedEncrypted,
 *   storedIv,
 *   process.env.ENCRYPTION_KEY
 * );
 * console.log(data.cardNumber);
 * ```
 */
export const decryptObject = async <T = any>(
  encrypted: string,
  iv: string,
  secret: string
): Promise<T> => {
  const decrypted = await decrypt(encrypted, iv, secret);
  return JSON.parse(decrypted) as T;
};

// ============================================================================
// Token Generation
// ============================================================================

/**
 * Generates a cryptographically secure random token
 *
 * @param length - Length of the token (default: 32)
 * @returns Random token string
 *
 * @example
 * ```typescript
 * const resetToken = generateRandomToken(64);
 * const verificationToken = generateRandomToken();
 * ```
 */
export const generateRandomToken = (length: number = 32): string => {
  return randomBytes(Math.ceil(length / 2))
    .toString("hex")
    .slice(0, length);
};

/**
 * Generates a cryptographically secure random string with custom character set
 *
 * @param length - Length of the string
 * @param charset - Character set to use (default: alphanumeric)
 * @returns Random string
 *
 * @example
 * ```typescript
 * const bookingRef = generateSecureRandomString(8, "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789");
 * const otp = generateSecureRandomString(6, "0123456789");
 * ```
 */
export const generateSecureRandomString = (
  length: number,
  charset: string = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
): string => {
  const randomBytesBuffer = randomBytes(length);
  let result = "";

  for (let i = 0; i < length; i++) {
    const byte = randomBytesBuffer[i];
    if (byte === undefined) continue;
    result += charset[byte % charset.length];
  }

  return result;
};

/**
 * Hashes a string using SHA-256
 *
 * @param text - Text to hash
 * @returns SHA-256 hash in hex format
 *
 * @example
 * ```typescript
 * const hash = hashSHA256("some data");
 * ```
 */
export const hashSHA256 = (text: string): string => {
  return createHash("sha256").update(text).digest("hex");
};
