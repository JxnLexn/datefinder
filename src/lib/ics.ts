import { createEvents, createEvent } from "ics";
import type { Event, EventSlot } from "@prisma/client";

import { resolveSlotRange } from "@/lib/slots";

const PRODUCT_ID = "datefinder.jxnlexn.de";

interface SlotContext {
  event: Event;
  slot: EventSlot;
}

function buildIcsEvent({ event, slot }: SlotContext, options?: { url?: string }) {
  const range = resolveSlotRange(
    slot,
    event.timezone,
    event.durationMinutes ?? undefined,
  );
  const start = range.start;
  const end = range.end;

  const startDate = start.toPlainDateTime();
  const durationMinutes = Math.max(
    Math.round(
      (end.toInstant().epochMilliseconds - start.toInstant().epochMilliseconds) / 60000,
    ),
    15,
  );

  return {
    productId: PRODUCT_ID,
    calName: "Datefinder",
    title: event.title,
    description: event.description ?? undefined,
    location: event.location ?? undefined,
    startInputType: "utc",
    startOutputType: "local",
    start: [
      startDate.year,
      startDate.month,
      startDate.day,
      startDate.hour,
      startDate.minute,
    ] as const,
    duration: { minutes: durationMinutes },
    status: "CONFIRMED" as const,
    url: options?.url,
  };
}

export function generateEventIcs(params: SlotContext, url?: string) {
  const eventConfig = buildIcsEvent(params, { url });
  const { error, value } = createEvent(eventConfig);
  if (error) {
    throw error;
  }
  return value;
}

export function generateCalendarFeed(entries: SlotContext[], baseUrl: string) {
  const normalizedBase = baseUrl.replace(/\/$/, "");
  const events = entries.map((entry) =>
    buildIcsEvent(entry, {
      url: `${normalizedBase}/${entry.event.slug ?? entry.event.shortId}`,
    }),
  );
  const { error, value } = createEvents(events);
  if (error) {
    throw error;
  }
  return value;
}
