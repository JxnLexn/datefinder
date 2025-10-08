"use server";

import { EventStatus, VoteValue } from "@prisma/client";
import { env } from "@/lib/env";
import { formatSlotLabel } from "@/lib/slots";
import { generateEventIcs } from "@/lib/ics";
import { sendFinalizationEmail } from "@/lib/email/notifications";
import { isBefore } from "date-fns";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { generateShortId } from "@/lib/id";
import { hashEventPasscode } from "@/lib/security";
import {
  clearGuestParticipantCookie,
  getGuestParticipantId,
  setGuestParticipantCookie,
} from "@/lib/cookies";
import { toSlug } from "@/lib/utils";
import { getCurrentUser } from "@/server/auth";
import {
  eventFormSchema,
  type EventFormInput,
  voteSubmissionSchema,
  type VoteSubmissionInput,
} from "@/server/validators/event";
import { joinEventSchema, type JoinEventInput } from "@/server/validators/participant";

async function findUniqueShortId() {
  let attempt = 0;
  while (attempt < 10) {
    const candidate = generateShortId();
    const existing = await prisma.event.findUnique({ where: { shortId: candidate } });
    if (!existing) return candidate;
    attempt += 1;
  }
  throw new Error("Konnte keine eindeutige Kurz-ID erzeugen");
}

async function ensureUniqueSlug(baseSlug: string) {
  if (!baseSlug) return null;
  let slug = baseSlug;
  let suffix = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const exists = await prisma.event.findUnique({ where: { slug } });
    if (!exists) return slug;
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }
}

function normalizeSegmentDate(date: Date) {
  const utc = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  return utc;
}

export async function createEventAction(rawInput: EventFormInput & { slug?: string }) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return { success: false as const, error: "UNAUTHENTICATED" };
  }

  const parsed = await eventFormSchema.safeParseAsync(rawInput);
  if (!parsed.success) {
    return {
      success: false as const,
      error: "VALIDATION_ERROR" as const,
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;
  const now = new Date();
  const status: EventStatus = isBefore(data.votingOpensAt, now)
    ? isBefore(now, data.votingClosesAt)
      ? EventStatus.OPEN
      : EventStatus.CLOSED
    : EventStatus.DRAFT;

  const shortId = await findUniqueShortId();
  const slugCandidate = rawInput.slug ? toSlug(rawInput.slug) : toSlug(data.title);
  const slug = await ensureUniqueSlug(slugCandidate);
  const passcodeHash =
    data.allowPasscode && data.passcode ? hashEventPasscode(data.passcode) : null;

  const slotsData = data.slots.map((slot) => {
    if (slot.slotType === "SEGMENT") {
      return {
        slotType: slot.slotType,
        segment: slot.segment,
        date: slot.date ? normalizeSegmentDate(slot.date) : null,
      };
    }
    return {
      slotType: slot.slotType,
      startAt: slot.startAt,
      endAt: slot.endAt,
    };
  });

  const event = await prisma.event.create({
    data: {
      shortId,
      slug,
      title: data.title,
      description: data.description || null,
      location: data.location || null,
      timezone: data.timezone,
      durationMinutes: data.durationMinutes || null,
      votingOpensAt: data.votingOpensAt,
      votingClosesAt: data.votingClosesAt,
      allowGuests: data.allowGuests,
      requireLogin: data.requireLogin,
      voteVisibility: data.voteVisibility,
      visibleAfterOwnVote: data.visibleAfterOwnVote,
      allowMaybe: data.allowMaybe,
      status,
      passcodeHash,
      createdByUserId: sessionUser.id,
      slots: {
        create: slotsData,
      },
      participants: {
        create: {
          userId: sessionUser.id,
          displayName: sessionUser.displayName,
          email: sessionUser.email,
          isOrganizer: true,
          isInvited: true,
        },
      },
    },
  });

  await prisma.auditLog.create({
    data: {
      eventId: event.id,
      actorUserId: sessionUser.id,
      action: "EVENT_CREATED",
      metadata: {
        title: event.title,
      },
    },
  });

  revalidatePath("/dashboard");
  return {
    success: true as const,
    eventId: event.id,
    eventSlug: event.slug ?? event.shortId,
  };
}

export async function joinEventAction(input: JoinEventInput) {
  const sessionUser = await getCurrentUser();
  const parsed = joinEventSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: "VALIDATION_ERROR" };
  }

  const data = parsed.data;
  const event = await prisma.event.findUnique({
    where: { id: data.eventId },
    include: { participants: true },
  });

  if (!event) {
    return { success: false as const, error: "NOT_FOUND" };
  }

  if (event.requireLogin && !sessionUser) {
    return { success: false as const, error: "LOGIN_REQUIRED" };
  }

  if (!sessionUser && !event.allowGuests) {
    return { success: false as const, error: "GUESTS_DISABLED" };
  }

  if (event.passcodeHash) {
    if (!data.passcode || hashEventPasscode(data.passcode) !== event.passcodeHash) {
      return { success: false as const, error: "INVALID_PASSCODE" };
    }
  }

  let participant;

  if (sessionUser) {
    participant = await prisma.participant.upsert({
      where: {
        eventId_userId: {
          eventId: event.id,
          userId: sessionUser.id,
        },
      },
      create: {
        eventId: event.id,
        userId: sessionUser.id,
        displayName: sessionUser.displayName,
        email: sessionUser.email,
        isInvited: true,
      },
      update: {
        displayName: sessionUser.displayName,
        email: sessionUser.email,
      },
    });
    clearGuestParticipantCookie(event.id);
  } else {
    participant = await prisma.participant.create({
      data: {
        eventId: event.id,
        displayName: data.displayName,
        email: data.email || null,
        isInvited: true,
      },
    });
    setGuestParticipantCookie(event.id, participant.id);
  }

  await prisma.auditLog.create({
    data: {
      eventId: event.id,
      actorUserId: sessionUser?.id,
      action: "PARTICIPANT_JOINED",
      metadata: {
        participantId: participant.id,
      },
    },
  });

  revalidatePath(`/${event.slug ?? event.shortId}`);

  return { success: true as const, participantId: participant.id };
}

export async function submitVotesAction(input: VoteSubmissionInput) {
  const sessionUser = await getCurrentUser();
  const parsed = voteSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: "VALIDATION_ERROR" };
  }

  const data = parsed.data;
  const event = await prisma.event.findUnique({
    where: { id: data.eventId },
    include: {
      slots: true,
    },
  });

  if (!event) {
    return { success: false as const, error: "NOT_FOUND" };
  }

  const now = new Date();
  if (now < event.votingOpensAt) {
    return { success: false as const, error: "VOTING_NOT_OPEN" };
  }
  if (
    now > event.votingClosesAt ||
    event.status === EventStatus.CLOSED ||
    event.status === EventStatus.FINALIZED
  ) {
    return { success: false as const, error: "VOTING_CLOSED" };
  }

  let participantId: string | null = null;
  if (sessionUser) {
    const participant = await prisma.participant.upsert({
      where: {
        eventId_userId: {
          eventId: event.id,
          userId: sessionUser.id,
        },
      },
      create: {
        eventId: event.id,
        userId: sessionUser.id,
        displayName: sessionUser.displayName,
        email: sessionUser.email,
        isInvited: true,
      },
      update: {
        displayName: sessionUser.displayName,
        email: sessionUser.email,
        lastActiveAt: new Date(),
      },
    });
    participantId = participant.id;
    clearGuestParticipantCookie(event.id);
  } else {
    participantId = getGuestParticipantId(event.id);
    if (!participantId) {
      return { success: false as const, error: "NO_PARTICIPANT" };
    }
  }

  if (!participantId) {
    return { success: false as const, error: "NO_PARTICIPANT" };
  }

  if (!event.allowMaybe) {
    data.votes = data.votes.map((vote) =>
      vote.value === VoteValue.MAYBE ? { ...vote, value: VoteValue.NO } : vote,
    );
  }

  const upserts = data.votes.map((vote) =>
    prisma.availabilityVote.upsert({
      where: {
        eventSlotId_participantId: {
          eventSlotId: vote.slotId,
          participantId,
        },
      },
      create: {
        eventSlotId: vote.slotId,
        participantId,
        value: vote.value as VoteValue,
        comment: vote.comment || null,
      },
      update: {
        value: vote.value as VoteValue,
        comment: vote.comment || null,
        updatedAt: new Date(),
      },
    }),
  );

  await prisma.$transaction(upserts);

  const participantRecord = await prisma.participant.findUnique({
    where: { id: participantId },
  });

  if (participantRecord?.email) {
    await prisma.invitation.updateMany({
      where: {
        eventId: event.id,
        email: participantRecord.email,
        acceptedAt: null,
      },
      data: {
        acceptedAt: new Date(),
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      eventId: event.id,
      actorUserId: sessionUser?.id,
      action: "VOTE_SUBMITTED",
      metadata: {
        participantId,
        votes: data.votes.length,
      },
    },
  });

  revalidatePath(`/${event.slug ?? event.shortId}`);
  revalidatePath(`/dashboard`);

  return { success: true as const };
}

export async function finalizeEventAction(
  eventId: string,
  slotId: string,
  note?: string,
) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return { success: false as const, error: "UNAUTHENTICATED" };
  }

  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      participants: true,
      slots: true,
    },
  });

  if (!event) {
    return { success: false as const, error: "NOT_FOUND" };
  }

  const isOrganizer = event.participants.some(
    (participant) => participant.userId === sessionUser.id && participant.isOrganizer,
  );
  const isAdmin = sessionUser.role === "ADMIN";
  if (!isOrganizer && !isAdmin) {
    return { success: false as const, error: "FORBIDDEN" };
  }

  const slot = event.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { success: false as const, error: "SLOT_NOT_FOUND" };
  }

  await prisma.$transaction([
    prisma.finalSelection.upsert({
      where: { eventId: event.id },
      create: {
        eventId: event.id,
        eventSlotId: slot.id,
        decidedByUserId: sessionUser.id,
        notes: note || null,
      },
      update: {
        eventSlotId: slot.id,
        decidedByUserId: sessionUser.id,
        notes: note || null,
        decidedAt: new Date(),
      },
    }),
    prisma.event.update({
      where: { id: event.id },
      data: {
        status: "FINALIZED",
      },
    }),
    prisma.auditLog.create({
      data: {
        eventId: event.id,
        actorUserId: sessionUser.id,
        action: "EVENT_FINALIZED",
        metadata: {
          slotId: slot.id,
        },
      },
    }),
  ]);

  const shareUrl = `${env.NEXTAUTH_URL}/${event.slug ?? event.shortId}`;
  const labels = formatSlotLabel(
    slot,
    event.timezone,
    event.durationMinutes ?? undefined,
  );
  const icsContent = generateEventIcs({ event, slot }, shareUrl);
  const attachments = [
    {
      filename: `${(event.slug ?? event.shortId).replace(/[^A-Za-z0-9_-]/g, "_")}.ics`,
      content: icsContent,
    },
  ];

  const recipients = Array.from(
    new Set(
      event.participants
        .map((participant) => participant.email)
        .filter((email): email is string => Boolean(email)),
    ),
  );

  await Promise.all(
    recipients.map((email) =>
      sendFinalizationEmail({
        email,
        eventTitle: event.title,
        summary: `${labels.primary} · ${labels.secondary}`,
        eventUrl: shareUrl,
        attachments,
      }),
    ),
  );

  revalidatePath(`/${event.slug ?? event.shortId}`);
  revalidatePath(`/${event.slug ?? event.shortId}/manage`);
  revalidatePath("/dashboard");

  return { success: true as const };
}
