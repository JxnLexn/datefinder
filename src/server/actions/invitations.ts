"use server";

import { randomBytes } from "node:crypto";
import { z } from "zod";

import { env, inviteTokenTtlMinutes } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { sendInvitationEmail } from "@/lib/email/notifications";
import { getCurrentUser } from "@/server/auth";
import { revalidatePath } from "next/cache";

const schema = z.object({
  eventId: z.string().cuid(),
  email: z.string().email(),
});

export async function sendInvitationAction(input: { eventId: string; email: string }) {
  const viewer = await getCurrentUser();
  if (!viewer) {
    return { success: false as const, error: "UNAUTHENTICATED" };
  }

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: "VALIDATION_ERROR" };
  }

  const event = await prisma.event.findUnique({
    where: { id: parsed.data.eventId },
    include: { participants: true },
  });

  if (!event) {
    return { success: false as const, error: "NOT_FOUND" };
  }

  const isOrganizer = event.participants.some(
    (participant) => participant.userId === viewer.id && participant.isOrganizer,
  );

  if (!isOrganizer && viewer.role !== "ADMIN") {
    return { success: false as const, error: "FORBIDDEN" };
  }

  const token = randomBytes(16).toString("hex");
  const expiresAt = new Date(Date.now() + inviteTokenTtlMinutes * 60 * 1000);

  await prisma.invitation.create({
    data: {
      eventId: event.id,
      email: parsed.data.email,
      token,
      invitedByUserId: viewer.id,
      expiresAt,
    },
  });

  const inviteUrl = `${env.NEXTAUTH_URL}/${event.slug ?? event.shortId}?invite=${token}`;
  const votingCloses = new Intl.DateTimeFormat("de-DE", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(event.votingClosesAt);

  await sendInvitationEmail({
    email: parsed.data.email,
    eventTitle: event.title,
    organizerName: viewer.displayName,
    inviteUrl,
    votingClosesAt: votingCloses,
  });

  revalidatePath(`/${event.slug ?? event.shortId}/manage`);

  return { success: true as const };
}
