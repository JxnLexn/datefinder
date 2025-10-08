import { VoteValue } from "@prisma/client";

import type { EventWithRelations } from "@/server/queries/events";

export interface SlotRankingEntry {
  slotId: string;
  yes: number;
  maybe: number;
  no: number;
  pending: number;
  allHands: boolean;
}

export function calculateSlotRanking(event: EventWithRelations): SlotRankingEntry[] {
  const participantIds = event.participants.map((participant) => participant.id);
  return event.slots.map((slot) => {
    let yes = 0;
    let maybe = 0;
    let no = 0;
    const responded = new Set<string>();

    slot.votes.forEach((vote) => {
      responded.add(vote.participantId);
      if (vote.value === VoteValue.YES) yes += 1;
      else if (vote.value === VoteValue.MAYBE) maybe += 1;
      else no += 1;
    });

    const pending = participantIds.filter((id) => !responded.has(id)).length;
    const everyoneResponded = pending === 0;
    const allHands =
      everyoneResponded &&
      slot.votes.every((vote) =>
        event.allowMaybe
          ? vote.value === VoteValue.YES || vote.value === VoteValue.MAYBE
          : vote.value === VoteValue.YES,
      );

    return {
      slotId: slot.id,
      yes,
      maybe,
      no,
      pending,
      allHands,
    };
  });
}

export function sortSlotsByPreference(entries: SlotRankingEntry[]): SlotRankingEntry[] {
  return [...entries].sort((a, b) => {
    if (a.allHands !== b.allHands) {
      return a.allHands ? -1 : 1;
    }
    if (a.yes !== b.yes) {
      return b.yes - a.yes;
    }
    const aScore = a.yes + a.maybe;
    const bScore = b.yes + b.maybe;
    if (aScore !== bScore) {
      return bScore - aScore;
    }
    return a.pending - b.pending;
  });
}
