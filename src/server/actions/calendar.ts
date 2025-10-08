"use server";

import { env } from "@/lib/env";
import { getCurrentUser } from "@/server/auth";
import { rotateCalendarFeedToken } from "@/server/services/calendar";

export async function generateCalendarFeedLinkAction() {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false as const, error: "UNAUTHENTICATED" };
  }

  const token = await rotateCalendarFeedToken(user.id);
  const url = `${env.NEXTAUTH_URL}/calendar.ics?token=${token}`;
  return { success: true as const, url };
}
