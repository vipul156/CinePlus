import { describe, expect, test } from "bun:test";
import {
  hashPassword,
  comparePassword,
  encrypt,
  decrypt,
  encryptObject,
  decryptObject,
  generateRandomToken,
  generateSecureRandomString,
  hashSHA256,
} from "@common/utils/crypto.util";

describe("Crypto Utilities", () => {
  describe("Password Hashing (bcrypt)", () => {
    test("should hash a password", async () => {
      const password = "mySecurePassword123";
      const hash = await hashPassword(password);

      expect(hash).toBeDefined();
      expect(typeof hash).toBe("string");
      expect(hash).not.toBe(password);
      expect(hash.startsWith("$2b$")).toBe(true); // bcrypt hash format
    });

    test("should generate different hashes for same password", async () => {
      const password = "samePassword";
      const hash1 = await hashPassword(password);
      const hash2 = await hashPassword(password);

      // Bcrypt uses salt, so hashes should be different
      expect(hash1).not.toBe(hash2);
    });

    test("should verify correct password", async () => {
      const password = "correctPassword";
      const hash = await hashPassword(password);

      const isValid = await comparePassword(password, hash);

      expect(isValid).toBe(true);
    });

    test("should reject incorrect password", async () => {
      const password = "correctPassword";
      const hash = await hashPassword(password);

      const isValid = await comparePassword("wrongPassword", hash);

      expect(isValid).toBe(false);
    });

    test("should handle empty password", async () => {
      const password = "";
      const hash = await hashPassword(password);

      const isValid = await comparePassword("", hash);

      expect(isValid).toBe(true);
    });

    test("should handle special characters in password", async () => {
      const password = "p@ssw0rd!#$%^&*()";
      const hash = await hashPassword(password);

      const isValid = await comparePassword(password, hash);

      expect(isValid).toBe(true);
    });
  });

  describe("AES-256 Encryption", () => {
    const secret = "this-is-a-very-secure-secret-key-with-32-chars!!";

    test("should encrypt and decrypt text", async () => {
      const plainText = "sensitive data";

      const { encrypted, iv } = await encrypt(plainText, secret);
      const decrypted = await decrypt(encrypted, iv, secret);

      expect(decrypted).toBe(plainText);
    });

    test("should generate different encrypted values for same input", async () => {
      const plainText = "same data";

      const result1 = await encrypt(plainText, secret);
      const result2 = await encrypt(plainText, secret);

      // Different IVs should produce different encrypted values
      expect(result1.encrypted).not.toBe(result2.encrypted);
      expect(result1.iv).not.toBe(result2.iv);
    });

    test("should throw error for short secret", async () => {
      const shortSecret = "short";

      await expect(encrypt("data", shortSecret)).rejects.toThrow(
        "Encryption secret must be at least 32 characters long"
      );
    });

    test("should handle long text", async () => {
      const longText = "a".repeat(10000);

      const { encrypted, iv } = await encrypt(longText, secret);
      const decrypted = await decrypt(encrypted, iv, secret);

      expect(decrypted).toBe(longText);
    });

    test("should handle special characters", async () => {
      const specialText = "Hello 世界! 🎬 @#$%^&*()";

      const { encrypted, iv } = await encrypt(specialText, secret);
      const decrypted = await decrypt(encrypted, iv, secret);

      expect(decrypted).toBe(specialText);
    });

    test("should fail decryption with wrong secret", async () => {
      const plainText = "secret message";
      const wrongSecret = "wrong-secret-key-with-32-characters!!";

      const { encrypted, iv } = await encrypt(plainText, secret);

      await expect(decrypt(encrypted, iv, wrongSecret)).rejects.toThrow();
    });

    test("should fail decryption with wrong IV", async () => {
      const plainText = "secret message";

      const { encrypted } = await encrypt(plainText, secret);
      const wrongIv = "0123456789abcdef0123456789abcdef";

      await expect(decrypt(encrypted, wrongIv, secret)).rejects.toThrow();
    });
  });

  describe("Object Encryption", () => {
    const secret = "this-is-a-very-secure-secret-key-with-32-chars!!";

    test("should encrypt and decrypt objects", async () => {
      const data = {
        cardNumber: "1234-5678-9012-3456",
        cvv: "123",
        expiry: "12/25",
      };

      const { encrypted, iv } = await encryptObject(data, secret);
      const decrypted = await decryptObject(encrypted, iv, secret);

      expect(decrypted).toEqual(data);
    });

    test("should handle nested objects", async () => {
      const data = {
        user: {
          name: "John Doe",
          email: "john@example.com",
          address: {
            street: "123 Main St",
            city: "New York",
          },
        },
      };

      const { encrypted, iv } = await encryptObject(data, secret);
      const decrypted = await decryptObject(encrypted, iv, secret);

      expect(decrypted).toEqual(data);
    });

    test("should handle arrays", async () => {
      const data = {
        items: [1, 2, 3, 4, 5],
        tags: ["movie", "booking", "cinema"],
      };

      const { encrypted, iv } = await encryptObject(data, secret);
      const decrypted = await decryptObject(encrypted, iv, secret);

      expect(decrypted).toEqual(data);
    });
  });

  describe("Token Generation", () => {
    test("should generate random token with default length", () => {
      const token = generateRandomToken();

      expect(token).toBeDefined();
      expect(token.length).toBe(32);
      expect(/^[a-f0-9]+$/.test(token)).toBe(true); // Hex format
    });

    test("should generate token with custom length", () => {
      const length = 64;
      const token = generateRandomToken(length);

      expect(token.length).toBe(length);
    });

    test("should generate different tokens", () => {
      const token1 = generateRandomToken();
      const token2 = generateRandomToken();

      expect(token1).not.toBe(token2);
    });

    test("should generate secure random string with default charset", () => {
      const str = generateSecureRandomString(16);

      expect(str.length).toBe(16);
      expect(/^[A-Za-z0-9]+$/.test(str)).toBe(true);
    });

    test("should generate secure random string with custom charset", () => {
      const charset = "0123456789";
      const str = generateSecureRandomString(6, charset);

      expect(str.length).toBe(6);
      expect(/^[0-9]+$/.test(str)).toBe(true);
    });

    test("should generate uppercase alphanumeric string", () => {
      const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
      const str = generateSecureRandomString(8, charset);

      expect(str.length).toBe(8);
      expect(/^[A-Z0-9]+$/.test(str)).toBe(true);
    });
  });

  describe("SHA-256 Hashing", () => {
    test("should hash a string", () => {
      const text = "hello world";
      const hash = hashSHA256(text);

      expect(hash).toBeDefined();
      expect(typeof hash).toBe("string");
      expect(hash.length).toBe(64); // SHA-256 produces 64 hex characters
    });

    test("should produce consistent hashes", () => {
      const text = "consistent data";
      const hash1 = hashSHA256(text);
      const hash2 = hashSHA256(text);

      expect(hash1).toBe(hash2);
    });

    test("should produce different hashes for different inputs", () => {
      const hash1 = hashSHA256("input1");
      const hash2 = hashSHA256("input2");

      expect(hash1).not.toBe(hash2);
    });

    test("should handle empty string", () => {
      const hash = hashSHA256("");

      expect(hash).toBeDefined();
      expect(hash.length).toBe(64);
    });
  });

  describe("Integration Tests", () => {
    test("should handle complete authentication flow", async () => {
      // User registration: hash password
      const password = "userPassword123";
      const hashedPassword = await hashPassword(password);

      // User login: verify password
      const isValid = await comparePassword(password, hashedPassword);
      expect(isValid).toBe(true);

      // Store sensitive data: encrypt
      const secret = "encryption-key-with-at-least-32-chars!!";
      const sensitiveData = { ssn: "123-45-6789", dob: "1990-01-01" };
      const { encrypted, iv } = await encryptObject(sensitiveData, secret);

      // Retrieve sensitive data: decrypt
      const decrypted = await decryptObject(encrypted, iv, secret);
      expect(decrypted).toEqual(sensitiveData);
    });

    test("should generate unique tokens for password reset", () => {
      const tokens = new Set();

      for (let i = 0; i < 100; i++) {
        tokens.add(generateRandomToken(32));
      }

      // All tokens should be unique
      expect(tokens.size).toBe(100);
    });

    test("should generate unique booking references", () => {
      const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
      const references = new Set();

      for (let i = 0; i < 100; i++) {
        references.add(generateSecureRandomString(8, charset));
      }

      // All references should be unique
      expect(references.size).toBe(100);
    });
  });
});
