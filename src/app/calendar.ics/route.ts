import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import { generateCalendarFeed } from "@/lib/ics";
import { prisma } from "@/lib/prisma";
import { getCalendarFeedOwner } from "@/server/services/calendar";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "token missing" }, { status: 400 });
  }

  const user = await getCalendarFeedOwner(token);
  if (!user) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const participants = await prisma.participant.findMany({
    where: {
      userId: user.id,
      event: {
        status: "FINALIZED",
      },
    },
    include: {
      event: {
        include: {
          finalSelection: {
            include: {
              eventSlot: true,
            },
          },
          slots: true,
        },
      },
    },
  });

  const entries = participants
    .map((participant) => {
      const event = participant.event;
      const slot = event.finalSelection?.eventSlot;
      if (!slot) {
        return null;
      }
      return {
        event,
        slot,
      };
    })
    .filter(
      (
        entry,
      ): entry is {
        event: (typeof participants)[number]["event"];
        slot: (typeof participants)[number]["event"]["slots"][number];
      } => Boolean(entry),
    );

  const calendar = generateCalendarFeed(entries, env.NEXTAUTH_URL);

  return new NextResponse(calendar, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
