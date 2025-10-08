import { randomBytes } from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateShortId(length = 6) {
  const buffer = randomBytes(length);
  let result = "";
  for (let i = 0; i < length; i += 1) {
    result += ALPHABET[buffer[i] % ALPHABET.length];
  }
  return result;
}
