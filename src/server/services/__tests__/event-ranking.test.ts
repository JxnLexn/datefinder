import { describe, expect, it } from "vitest";
import { VoteValue } from "@prisma/client";

import type { EventWithRelations } from "@/server/queries/events";
import {
  calculateSlotRanking,
  sortSlotsByPreference,
  type SlotRankingEntry,
} from "@/server/services/event-ranking";

type MinimalEvent = Pick<EventWithRelations, "allowMaybe" | "participants" | "slots"> & {
  participants: Array<Pick<EventWithRelations["participants"][number], "id">>;
  slots: Array<
    Pick<EventWithRelations["slots"][number], "id" | "votes"> & {
      votes: Array<
        Pick<
          EventWithRelations["slots"][number]["votes"][number],
          "participantId" | "value"
        >
      >;
    }
  >;
};

const baseEvent: MinimalEvent = {
  participants: [{ id: "p1" }, { id: "p2" }, { id: "p3" }],
  allowMaybe: true,
  slots: [],
};

const createSlot = (
  id: string,
  votes: MinimalEvent["slots"][number]["votes"],
): MinimalEvent["slots"][number] => ({
  id,
  votes,
});

const asEventWithRelations = (event: MinimalEvent): EventWithRelations =>
  event as unknown as EventWithRelations;

describe("calculateSlotRanking", () => {
  it("computes vote totals and all-hands detection", () => {
    const event = {
      ...baseEvent,
      slots: [
        createSlot("s1", [
          { participantId: "p1", value: VoteValue.YES },
          { participantId: "p2", value: VoteValue.MAYBE },
          { participantId: "p3", value: VoteValue.YES },
        ]),
        createSlot("s2", [{ participantId: "p1", value: VoteValue.NO }]),
      ],
    } satisfies MinimalEvent;

    const ranking = calculateSlotRanking(asEventWithRelations(event));
    expect(ranking).toHaveLength(2);

    const first = ranking.find((entry) => entry.slotId === "s1");
    expect(first).toMatchObject({ yes: 2, maybe: 1, no: 0, allHands: true });

    const second = ranking.find((entry) => entry.slotId === "s2");
    expect(second).toMatchObject({ yes: 0, maybe: 0, no: 1, pending: 2 });
  });

  it("sorts slots by preference", () => {
    const entries: SlotRankingEntry[] = [
      { slotId: "a", yes: 1, maybe: 1, no: 0, pending: 0, allHands: false },
      { slotId: "b", yes: 3, maybe: 0, no: 0, pending: 0, allHands: true },
      { slotId: "c", yes: 2, maybe: 1, no: 0, pending: 1, allHands: false },
    ];

    const sorted = sortSlotsByPreference(entries);
    expect(sorted.map((entry) => entry.slotId)).toEqual(["b", "c", "a"]);
  });
});
