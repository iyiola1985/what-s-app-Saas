import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const KEY_VERSION = 1;

export type EncryptedPayload = {
  ciphertext: string;
  iv: string;
  tag: string;
  keyVersion: number;
};

export function decodeEncryptionKey(keyMaterial: string): Buffer {
  const trimmed = keyMaterial.trim();
  const fromBase64 = Buffer.from(trimmed, "base64");
  if (fromBase64.length === 32) {
    return fromBase64;
  }
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    return Buffer.from(trimmed, "hex");
  }
  throw new Error("CREDENTIAL_ENCRYPTION_KEY must be 32 bytes, encoded as base64 or hex.");
}

export function encryptString(plaintext: string, keyMaterial: string): EncryptedPayload {
  const key = decodeEncryptionKey(keyMaterial);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    ciphertext: ciphertext.toString("base64"),
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    keyVersion: KEY_VERSION,
  };
}

export function decryptString(payload: EncryptedPayload, keyMaterial: string): string {
  const key = decodeEncryptionKey(keyMaterial);
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(payload.iv, "base64"));
  decipher.setAuthTag(Buffer.from(payload.tag, "base64"));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, "base64")),
    decipher.final(),
  ]);
  return plaintext.toString("utf8");
}

export function hashSecret(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function secretsMatch(leftHash: string, rightHash: string): boolean {
  const left = Buffer.from(leftHash, "hex");
  const right = Buffer.from(rightHash, "hex");
  if (left.length === 0 || left.length !== right.length) {
    return false;
  }
  return timingSafeEqual(left, right);
}

function encodeToken(bytes: Buffer): string {
  return bytes
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

export function generateApiKey(): { raw: string; prefix: string; lastFour: string; hash: string } {
  const raw = `cf_live_${encodeToken(randomBytes(32))}`;
  return {
    raw,
    prefix: raw.slice(0, 16),
    lastFour: raw.slice(-4),
    hash: hashSecret(raw),
  };
}

export function generateWebhookSecret(): { raw: string; prefix: string; hash: string } {
  const raw = `whsec_${encodeToken(randomBytes(32))}`;
  return {
    raw,
    prefix: raw.slice(0, 12),
    hash: hashSecret(raw),
  };
}

export function generateInvitationToken(): { raw: string; hash: string } {
  const raw = encodeToken(randomBytes(32));
  return { raw, hash: hashSecret(raw) };
}
