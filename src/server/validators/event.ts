import { z } from "zod";

const slotBaseSchema = z.object({
  slotType: z.enum(["SEGMENT", "CUSTOM"] as const),
  segment: z.enum(["MORNING", "AFTERNOON", "EVENING"] as const).optional(),
  date: z.coerce.date().optional(),
  startAt: z.coerce.date().optional(),
  endAt: z.coerce.date().optional(),
});

export const eventSlotSchema = slotBaseSchema.superRefine((value, ctx) => {
  if (value.slotType === "SEGMENT") {
    if (!value.date) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Ein Datum ist erforderlich",
        path: ["date"],
      });
    }
    if (!value.segment) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Bitte Segment auswählen",
        path: ["segment"],
      });
    }
  }

  if (value.slotType === "CUSTOM") {
    if (!value.startAt || !value.endAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Start- und Endzeit sind erforderlich",
      });
    } else if (value.endAt <= value.startAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Endzeit muss nach der Startzeit liegen",
        path: ["endAt"],
      });
    }
  }
});

export const eventFormSchema = z
  .object({
    title: z.string().min(3).max(120),
    description: z.string().max(1_000).optional().or(z.literal("")),
    location: z.string().max(240).optional().or(z.literal("")),
    timezone: z.string().default("Europe/Berlin"),
    durationMinutes: z.coerce.number().int().positive().optional(),
    votingOpensAt: z.coerce.date(),
    votingClosesAt: z.coerce.date(),
    allowGuests: z.coerce.boolean(),
    requireLogin: z.coerce.boolean(),
    voteVisibility: z.enum(["HIDDEN", "AGGREGATED", "FULL"] as const),
    visibleAfterOwnVote: z.coerce.boolean(),
    allowMaybe: z.coerce.boolean(),
    allowMaybeComments: z.coerce.boolean().optional(),
    allowPasscode: z.coerce.boolean().optional(),
    passcode: z.string().max(32).optional().or(z.literal("")),
    slots: z.array(eventSlotSchema),
  })
  .superRefine((value, ctx) => {
    if (value.votingClosesAt <= value.votingOpensAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Die Abstimmung muss nach dem Start enden",
        path: ["votingClosesAt"],
      });
    }

    if (!value.slots || value.slots.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Mindestens ein Termin-Slot ist erforderlich",
        path: ["slots"],
      });
    }

    if (value.requireLogin && value.allowGuests) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Gäste sind nicht erlaubt, wenn Login verpflichtend ist",
        path: ["allowGuests"],
      });
    }

    if (!value.allowPasscode && value.passcode) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Passcode darf nur gesetzt werden, wenn die Option aktiviert ist",
        path: ["passcode"],
      });
    }
  });

export type EventFormInput = z.infer<typeof eventFormSchema>;

export const voteSubmissionSchema = z.object({
  eventId: z.string().cuid(),
  votes: z.array(
    z.object({
      slotId: z.string().cuid(),
      value: z.enum(["YES", "NO", "MAYBE"] as const),
      comment: z.string().max(280).optional().or(z.literal("")),
    }),
  ),
});

export type VoteSubmissionInput = z.infer<typeof voteSubmissionSchema>;
