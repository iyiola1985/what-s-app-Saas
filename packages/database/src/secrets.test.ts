import { describe, expect, it } from "vitest";
import {
  decryptString,
  encryptString,
  generateApiKey,
  hashSecret,
  secretsMatch,
} from "./secrets";

const TEST_KEY = Buffer.alloc(32, 7).toString("base64");

describe("credential encryption", () => {
  it("round-trips a token and does not store it as plaintext", () => {
    const token = "EAA-meta-access-token-example";
    const encrypted = encryptString(token, TEST_KEY);
    expect(encrypted.ciphertext.includes(token)).toBe(false);
    expect(encrypted.keyVersion).toBe(1);
    expect(decryptString(encrypted, TEST_KEY)).toBe(token);
  });

  it("rejects a different key", () => {
    const encrypted = encryptString("secret", TEST_KEY);
    const other = Buffer.alloc(32, 9).toString("base64");
    expect(() => decryptString(encrypted, other)).toThrow();
  });
});

describe("api keys", () => {
  it("stores only a hash and can be checked without keeping the raw key", () => {
    const key = generateApiKey();
    expect(key.raw.startsWith("cf_live_")).toBe(true);
    expect(key.hash).not.toBe(key.raw);
    expect(key.hash).toBe(hashSecret(key.raw));
    expect(secretsMatch(key.hash, hashSecret(key.raw))).toBe(true);
    expect(key.prefix.length).toBeGreaterThan(0);
    expect(key.lastFour).toBe(key.raw.slice(-4));
    expect(key.raw.includes(key.hash)).toBe(false);
  });
});
