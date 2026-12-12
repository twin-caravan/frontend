/**
 * Create an Idempotency-Key for a trade request.
 *
 * `crypto.randomUUID` exists only in secure contexts (HTTPS or localhost), so
 * opening the app over a LAN address like http://192.168.0.10:5173 needs the
 * `getRandomValues` fallback. The backend parses the key as a UUID, so the
 * fallback produces the same RFC 4122 version 4 format.
 */
export function createIdempotencyKey(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();

  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // RFC 4122 variant
  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
