import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { EventStatus } from "@prisma/client";

import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";

async function handleRequest(request: NextRequest) {
  if (!env.CRON_SECRET) {
    return NextResponse.json({ error: "Cron secret not configured" }, { status: 500 });
  }

  const providedSecret =
    request.headers.get("x-cron-secret") ?? request.nextUrl.searchParams.get("secret");

  if (providedSecret !== env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();

  const drafts = await prisma.event.findMany({
    where: {
      status: EventStatus.DRAFT,
      votingOpensAt: { lte: now },
    },
    select: {
      id: true,
      slug: true,
      shortId: true,
    },
  });

  const openEvents = await prisma.event.findMany({
    where: {
      status: EventStatus.OPEN,
      votingClosesAt: { lte: now },
    },
    select: {
      id: true,
      slug: true,
      shortId: true,
    },
  });

  const opened: string[] = [];
  const closed: string[] = [];

  for (const event of drafts) {
    await prisma.$transaction([
      prisma.event.update({
        where: { id: event.id },
        data: { status: EventStatus.OPEN },
      }),
      prisma.auditLog.create({
        data: {
          eventId: event.id,
          action: "cron.status.opened",
        },
      }),
    ]);
    opened.push(event.id);

    const identifier = event.slug ?? event.shortId;
    await revalidatePath(`/${identifier}`);
    await revalidatePath(`/${identifier}/manage`);
  }

  for (const event of openEvents) {
    await prisma.$transaction([
      prisma.event.update({
        where: { id: event.id },
        data: { status: EventStatus.CLOSED },
      }),
      prisma.auditLog.create({
        data: {
          eventId: event.id,
          action: "cron.status.closed",
        },
      }),
    ]);
    closed.push(event.id);

    const identifier = event.slug ?? event.shortId;
    await revalidatePath(`/${identifier}`);
    await revalidatePath(`/${identifier}/manage`);
  }

  if (opened.length || closed.length) {
    await revalidatePath("/dashboard");
  }

  return NextResponse.json({
    processedAt: now.toISOString(),
    openedCount: opened.length,
    closedCount: closed.length,
    opened,
    closed,
  });
}

export async function GET(request: NextRequest) {
  return handleRequest(request);
}

export async function POST(request: NextRequest) {
  return handleRequest(request);
}
