import { SlotType } from "@prisma/client";
import { Temporal } from "@js-temporal/polyfill";

const SEGMENT_RANGES: Record<string, { start: number; end: number }> = {
  MORNING: { start: 9, end: 12 },
  AFTERNOON: { start: 12, end: 17 },
  EVENING: { start: 17, end: 22 },
};

interface SlotLike {
  slotType: SlotType;
  date: Date | null;
  segment?: string | null;
  startAt?: Date | null;
  endAt?: Date | null;
}

export function resolveSlotRange(
  slot: SlotLike,
  timezone: string,
  durationMinutes?: number | null,
) {
  if (slot.slotType === SlotType.CUSTOM && slot.startAt) {
    const start = Temporal.Instant.from(slot.startAt.toISOString());
    const endInstant = slot.endAt
      ? Temporal.Instant.from(slot.endAt.toISOString())
      : start.add({ minutes: durationMinutes ?? 60 });
    return {
      start: start.toZonedDateTimeISO(timezone),
      end: endInstant.toZonedDateTimeISO(timezone),
    };
  }

  if (!slot.date || !slot.segment) {
    throw new Error("Segment-Slot benötigt Datum und Segment");
  }

  const base = Temporal.Instant.from(slot.date.toISOString()).toZonedDateTimeISO(
    timezone,
  );
  const range = SEGMENT_RANGES[slot.segment] ?? SEGMENT_RANGES.MORNING;
  const start = base.with({ hour: range.start, minute: 0, second: 0, millisecond: 0 });
  const end = durationMinutes
    ? start.add({ minutes: durationMinutes })
    : base.with({ hour: range.end, minute: 0, second: 0, millisecond: 0 });

  return { start, end };
}

export function formatSlotLabel(
  slot: SlotLike,
  timezone: string,
  durationMinutes?: number | null,
) {
  const range = resolveSlotRange(slot, timezone, durationMinutes);
  const startDate = new Date(range.start.toInstant().epochMilliseconds);
  const endDate = new Date(range.end.toInstant().epochMilliseconds);

  const dateFormatter = new Intl.DateTimeFormat("de-DE", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  const timeFormatter = new Intl.DateTimeFormat("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: timezone,
  });

  return {
    primary: dateFormatter.format(startDate),
    secondary: `${timeFormatter.format(startDate)} – ${timeFormatter.format(endDate)}`,
    start: startDate,
    end: endDate,
  };
}
