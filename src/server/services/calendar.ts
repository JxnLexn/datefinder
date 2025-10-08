import { randomBytes } from "node:crypto";

import { prisma } from "@/lib/prisma";
import { hashWithSecret } from "@/lib/security";

export async function rotateCalendarFeedToken(userId: string) {
  const plainToken = randomBytes(24).toString("hex");
  const tokenHash = hashWithSecret(plainToken);

  await prisma.calendarFeedToken.upsert({
    where: { userId },
    update: {
      tokenHash,
      createdAt: new Date(),
    },
    create: {
      userId,
      tokenHash,
    },
  });

  return plainToken;
}

export async function getCalendarFeedOwner(token: string) {
  const tokenHash = hashWithSecret(token);
  const record = await prisma.calendarFeedToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });
  if (!record) return null;
  await prisma.calendarFeedToken.update({
    where: { id: record.id },
    data: { lastAccessedAt: new Date() },
  });
  return record.user;
}
