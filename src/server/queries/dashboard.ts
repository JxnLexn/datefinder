import { EventStatus } from "@prisma/client";
import { isBefore } from "date-fns";

import { prisma } from "@/lib/prisma";
import { resolveSlotRange } from "@/lib/slots";

export interface DashboardEventEntry {
  eventId: string;
  title: string;
  shortId: string;
  slug?: string | null;
  votingClosesAt: Date;
  timezone: string;
  finalStart?: Date;
  finalEnd?: Date;
}

export interface DashboardData {
  invitations: DashboardEventEntry[];
  upcoming: DashboardEventEntry[];
  past: DashboardEventEntry[];
}

export async function getDashboardData(userId: string): Promise<DashboardData> {
  const participants = await prisma.participant.findMany({
    where: { userId },
    include: {
      votes: true,
      event: {
        include: {
          slots: true,
          finalSelection: {
            include: {
              eventSlot: true,
            },
          },
        },
      },
    },
  });

  const now = new Date();

  const invitations: DashboardEventEntry[] = [];
  const upcoming: DashboardEventEntry[] = [];
  const past: DashboardEventEntry[] = [];

  participants.forEach((participant) => {
    const { event } = participant;
    const baseEntry: DashboardEventEntry = {
      eventId: event.id,
      title: event.title,
      shortId: event.shortId,
      slug: event.slug,
      votingClosesAt: event.votingClosesAt,
      timezone: event.timezone,
    };

    if (event.status === EventStatus.OPEN) {
      const respondedSlots = new Set(participant.votes.map((vote) => vote.eventSlotId));
      const hasPending = event.slots.some((slot) => !respondedSlots.has(slot.id));
      if (hasPending) {
        invitations.push(baseEntry);
      }
      return;
    }

    if (event.status === EventStatus.FINALIZED && event.finalSelection) {
      const finalSlot =
        event.finalSelection.eventSlot ??
        event.slots.find((s) => s.id === event.finalSelection?.eventSlotId);
      if (finalSlot) {
        const range = resolveSlotRange(finalSlot, event.timezone, event.durationMinutes);
        const entry = {
          ...baseEntry,
          finalStart: new Date(range.start.toInstant().epochMilliseconds),
          finalEnd: new Date(range.end.toInstant().epochMilliseconds),
        };
        if (isBefore(now, entry.finalEnd!)) {
          upcoming.push(entry);
        } else {
          past.push(entry);
        }
      }
    }
  });

  invitations.sort((a, b) => a.votingClosesAt.getTime() - b.votingClosesAt.getTime());
  upcoming.sort(
    (a, b) => (a.finalStart?.getTime() ?? 0) - (b.finalStart?.getTime() ?? 0),
  );
  past.sort((a, b) => (b.finalStart?.getTime() ?? 0) - (a.finalStart?.getTime() ?? 0));

  return { invitations, upcoming, past };
}
