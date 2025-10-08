import { createHmac } from "node:crypto";

import { cookies } from "next/headers";

import { env } from "@/lib/env";

const COOKIE_PREFIX = "df.participant.";

function sign(value: string) {
  return createHmac("sha256", env.NEXTAUTH_SECRET).update(value).digest("hex");
}

export function setGuestParticipantCookie(eventId: string, participantId: string) {
  const value = `${participantId}.${sign(participantId)}`;
  cookies().set({
    name: `${COOKIE_PREFIX}${eventId}`,
    value,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
}

export function getGuestParticipantId(eventId: string) {
  const cookie = cookies().get(`${COOKIE_PREFIX}${eventId}`);
  if (!cookie) return null;
  const [participantId, signature] = cookie.value.split(".");
  if (!participantId || !signature) return null;
  if (sign(participantId) !== signature) return null;
  return participantId;
}

export function clearGuestParticipantCookie(eventId: string) {
  cookies().delete(`${COOKIE_PREFIX}${eventId}`);
}
