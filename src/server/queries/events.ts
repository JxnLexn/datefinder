import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

const eventWithRelations = Prisma.validator<Prisma.EventDefaultArgs>()({
  include: {
    slots: {
      include: {
        votes: {
          include: {
            participant: true,
          },
        },
        finalSelection: true,
      },
      orderBy: [{ date: "asc" }, { startAt: "asc" }, { segment: "asc" }],
    },
    participants: {
      orderBy: {
        displayName: "asc",
      },
    },
    invitations: true,
    finalSelection: true,
    auditLogs: {
      orderBy: { createdAt: "desc" },
      take: 50,
    },
  },
});

export type EventWithRelations = Prisma.EventGetPayload<typeof eventWithRelations>;

function buildEventWhere(identifier: string) {
  if (/^[A-Z0-9]{6}$/.test(identifier)) {
    return { shortId: identifier };
  }
  if (identifier.length > 20 && identifier.startsWith("c")) {
    return { id: identifier };
  }
  return { slug: identifier };
}

export async function getEventByIdentifier(identifier: string) {
  return prisma.event.findFirst({
    where: buildEventWhere(identifier),
    ...eventWithRelations,
  });
}

export async function getEventById(eventId: string) {
  return prisma.event.findUnique({
    where: { id: eventId },
    ...eventWithRelations,
  });
}
