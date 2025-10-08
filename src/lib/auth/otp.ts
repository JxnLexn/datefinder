import { randomInt, createHash } from "node:crypto";
import { addMinutes, isBefore } from "date-fns";

import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";

const OTP_TTL_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;
const OTP_LOCK_MINUTES = 15;

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function generateOtpCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

function hashOtp(email: string, code: string) {
  return createHash("sha256")
    .update(`${email}|${code}|${env.NEXTAUTH_SECRET}`)
    .digest("hex");
}

export async function createOneTimePassword(email: string) {
  const normalizedEmail = normalizeEmail(email);
  const code = generateOtpCode();
  const codeHash = hashOtp(normalizedEmail, code);
  const expiresAt = addMinutes(new Date(), OTP_TTL_MINUTES);

  await prisma.oneTimePassword.deleteMany({
    where: {
      email: normalizedEmail,
      OR: [{ expiresAt: { lt: new Date() } }, { consumedAt: { not: null } }],
    },
  });

  await prisma.oneTimePassword.create({
    data: {
      email: normalizedEmail,
      codeHash,
      expiresAt,
    },
  });

  return { code, expiresAt };
}

export async function verifyOneTimePassword(email: string, code: string) {
  const normalizedEmail = normalizeEmail(email);
  const record = await prisma.oneTimePassword.findFirst({
    where: {
      email: normalizedEmail,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!record) {
    return { valid: false, reason: "not_found" as const };
  }

  if (record.lockedUntil && isBefore(new Date(), record.lockedUntil)) {
    return { valid: false, reason: "locked" as const };
  }

  if (record.consumedAt) {
    return { valid: false, reason: "consumed" as const };
  }

  if (isBefore(record.expiresAt, new Date())) {
    return { valid: false, reason: "expired" as const };
  }

  const isMatch = record.codeHash === hashOtp(normalizedEmail, code);

  if (!isMatch) {
    const attempts = record.attempts + 1;
    const lockedUntil =
      attempts >= OTP_MAX_ATTEMPTS ? addMinutes(new Date(), OTP_LOCK_MINUTES) : null;
    await prisma.oneTimePassword.update({
      where: { id: record.id },
      data: {
        attempts,
        lockedUntil,
      },
    });
    return { valid: false, reason: lockedUntil ? "locked" : "mismatch" } as const;
  }

  await prisma.oneTimePassword.update({
    where: { id: record.id },
    data: {
      consumedAt: new Date(),
      attempts: { set: 0 },
      lockedUntil: null,
    },
  });

  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

  return { valid: true, user } as const;
}
