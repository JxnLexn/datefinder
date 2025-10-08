import { NextResponse } from "next/server";
import { EventStatus } from "@prisma/client";

import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";

function isAuthorized(request: Request) {
  if (!env.CRON_SECRET) {
    return true;
  }
  const token = new URL(request.url).searchParams.get("token");
  const authHeader = request.headers.get("authorization");
  if (token && token === env.CRON_SECRET) {
    return true;
  }
  if (authHeader && authHeader === `Bearer ${env.CRON_SECRET}`) {
    return true;
  }
  return false;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const now = new Date();

  const opened = await prisma.event.updateMany({
    where: {
      status: EventStatus.DRAFT,
      votingOpensAt: { lte: now },
      votingClosesAt: { gt: now },
    },
    data: { status: EventStatus.OPEN },
  });

  const closed = await prisma.event.updateMany({
    where: {
      status: EventStatus.OPEN,
      votingClosesAt: { lt: now },
    },
    data: { status: EventStatus.CLOSED },
  });

  return NextResponse.json({ opened: opened.count, closed: closed.count });
}
