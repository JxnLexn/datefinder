import { createHash, randomBytes } from "node:crypto";

import { env } from "@/lib/env";

const FALLBACK_SALT = randomBytes(16).toString("hex");

export function hashEventPasscode(passcode: string) {
  const salt = env.EVENT_PASSCODE_SALT ?? FALLBACK_SALT;
  return createHash("sha256").update(`${salt}|${passcode}`).digest("hex");
}

export function hashWithSecret(value: string) {
  return createHash("sha256").update(`${env.NEXTAUTH_SECRET}|${value}`).digest("hex");
}
