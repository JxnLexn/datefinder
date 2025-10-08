import { describe, expect, it } from "vitest";
import { VoteValue } from "@prisma/client";

import { calculateSlotRanking, sortSlotsByPreference } from "@/server/services/event-ranking";

const baseEvent = {
  participants: [
    { id: "p1" },
    { id: "p2" },
    { id: "p3" },
  ],
  allowMaybe: true,
} as any;

const baseSlot = {
  votes: [],
} as any;

describe("calculateSlotRanking", () => {
  it("computes vote totals and all-hands detection", () => {
    const event = {
      ...baseEvent,
      slots: [
        {
          ...baseSlot,
          id: "s1",
          votes: [
            { participantId: "p1", value: VoteValue.YES },
            { participantId: "p2", value: VoteValue.MAYBE },
            { participantId: "p3", value: VoteValue.YES },
          ],
        },
        {
          ...baseSlot,
          id: "s2",
          votes: [
            { participantId: "p1", value: VoteValue.NO },
          ],
        },
      ],
    } as any;

    const ranking = calculateSlotRanking(event);
    expect(ranking).toHaveLength(2);

    const first = ranking.find((entry) => entry.slotId === "s1");
    expect(first).toMatchObject({ yes: 2, maybe: 1, no: 0, allHands: true });

    const second = ranking.find((entry) => entry.slotId === "s2");
    expect(second).toMatchObject({ yes: 0, maybe: 0, no: 1, pending: 2 });
  });

  it("sorts slots by preference", () => {
    const entries = [
      { slotId: "a", yes: 1, maybe: 1, no: 0, pending: 0, allHands: false },
      { slotId: "b", yes: 3, maybe: 0, no: 0, pending: 0, allHands: true },
      { slotId: "c", yes: 2, maybe: 1, no: 0, pending: 1, allHands: false },
    ];

    const sorted = sortSlotsByPreference(entries);
    expect(sorted.map((entry) => entry.slotId)).toEqual(["b", "c", "a"]);
  });
});
