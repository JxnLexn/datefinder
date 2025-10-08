import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import { generateEventIcs } from "@/lib/ics";
import { getEventByIdentifier } from "@/server/queries/events";

export async function GET(
  request: Request,
  { params }: { params: { idOrSlug: string } },
) {
  const event = await getEventByIdentifier(params.idOrSlug);
  if (!event || !event.finalSelection) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  const slot = event.slots.find((s) => s.id === event.finalSelection?.eventSlotId);
  if (!slot) {
    return NextResponse.json({ error: "slot not found" }, { status: 404 });
  }

  const shareUrl = `${env.NEXTAUTH_URL}/${event.slug ?? event.shortId}`;
  const icsContent = generateEventIcs({ event, slot }, shareUrl);

  return new NextResponse(icsContent, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${(event.slug ?? event.shortId).replace(/[^A-Za-z0-9_-]/g, "_")}.ics"`,
    },
  });
}
