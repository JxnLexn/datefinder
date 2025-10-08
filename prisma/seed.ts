import "dotenv/config";

import { addDays, set } from "date-fns";
import {
  PrismaClient,
  Role,
  VoteVisibility,
  EventStatus,
  SlotType,
  Segment,
  VoteValue,
} from "@prisma/client";

import { hashPassword } from "../src/lib/auth/password";
import { env } from "../src/lib/env";

const prisma = new PrismaClient();

function generateShortId() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < 6; i += 1) {
    result += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return result;
}

async function seedAdmin() {
  const hashedPassword = await hashPassword(env.ADMIN_PASSWORD);

  const admin = await prisma.user.upsert({
    where: { email: env.ADMIN_EMAIL.toLowerCase() },
    update: {
      role: Role.ADMIN,
      passwordHash: hashedPassword,
      displayName: "Administrator",
      name: "Administrator",
      emailVerified: new Date(),
    },
    create: {
      email: env.ADMIN_EMAIL.toLowerCase(),
      role: Role.ADMIN,
      displayName: "Administrator",
      name: "Administrator",
      passwordHash: hashedPassword,
      emailVerified: new Date(),
    },
  });

  return admin;
}

async function seedSampleEvent(adminId: string) {
  const existing = await prisma.event.findUnique({
    where: { slug: "fruehstuecken-in-ulm" },
  });
  if (existing) {
    return existing;
  }

  const now = new Date();
  const votingOpensAt = set(now, { hours: 8, minutes: 0, seconds: 0, milliseconds: 0 });
  const votingClosesAt = addDays(votingOpensAt, 3);

  const event = await prisma.event.create({
    data: {
      shortId: generateShortId(),
      slug: "fruehstuecken-in-ulm",
      title: "Gemeinsames Frühstück in Ulm",
      description:
        "Finden wir einen Termin für ein gemütliches Frühstück in der Innenstadt. Bitte gebt auch eventuelle Lebensmittelwünsche an.",
      location: "Café Schiller, Ulm",
      timezone: "Europe/Berlin",
      durationMinutes: 90,
      votingOpensAt,
      votingClosesAt,
      allowGuests: true,
      requireLogin: false,
      voteVisibility: VoteVisibility.HIDDEN,
      visibleAfterOwnVote: false,
      allowMaybe: true,
      status: EventStatus.OPEN,
      createdByUserId: adminId,
      participants: {
        create: [
          {
            userId: adminId,
            displayName: "Anna (Organisatorin)",
            email: env.ADMIN_EMAIL,
            isInvited: true,
            isOrganizer: true,
          },
          {
            displayName: "Ben",
            email: "ben@example.com",
            isInvited: true,
          },
          {
            displayName: "Carla",
            email: "carla@example.com",
            isInvited: true,
          },
        ],
      },
    },
    include: {
      participants: true,
    },
  });

  const [anna, ben, carla] = event.participants;

  await prisma.eventSlot.createMany({
    data: [
      {
        eventId: event.id,
        slotType: SlotType.SEGMENT,
        date: addDays(votingOpensAt, 5),
        segment: Segment.MORNING,
      },
      {
        eventId: event.id,
        slotType: SlotType.SEGMENT,
        date: addDays(votingOpensAt, 5),
        segment: Segment.EVENING,
      },
      {
        eventId: event.id,
        slotType: SlotType.CUSTOM,
        startAt: addDays(
          set(now, { hours: 9, minutes: 30, seconds: 0, milliseconds: 0 }),
          6,
        ),
        endAt: addDays(
          set(now, { hours: 11, minutes: 0, seconds: 0, milliseconds: 0 }),
          6,
        ),
      },
    ],
  });

  const createdSlots = await prisma.eventSlot.findMany({ where: { eventId: event.id } });

  const votesData = createdSlots.flatMap((slot) => {
    const yesParticipants = [anna, ben];
    const maybeParticipants = [carla];

    return [
      ...yesParticipants.map((participant) => ({
        eventSlotId: slot.id,
        participantId: participant.id,
        value: VoteValue.YES,
      })),
      ...maybeParticipants.map((participant) => ({
        eventSlotId: slot.id,
        participantId: participant.id,
        value: VoteValue.MAYBE,
      })),
    ];
  });

  await prisma.availabilityVote.createMany({ data: votesData });

  await prisma.auditLog.create({
    data: {
      eventId: event.id,
      actorUserId: adminId,
      action: "EVENT_SEEDED",
      metadata: {
        message: "Seed-Daten erstellt",
      },
    },
  });

  return event;
}

async function main() {
  const admin = await seedAdmin();
  await seedSampleEvent(admin.id);

  console.log("Seed-Daten erfolgreich erstellt.");
}

main()
  .catch((error) => {
    console.error("Seed fehlgeschlagen", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
