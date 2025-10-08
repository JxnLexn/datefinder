import { z } from "zod";

export const joinEventSchema = z.object({
  eventId: z.string().cuid(),
  displayName: z.string().min(2).max(120),
  email: z.string().email().optional().or(z.literal("")),
  passcode: z.string().max(32).optional().or(z.literal("")),
});

export type JoinEventInput = z.infer<typeof joinEventSchema>;
