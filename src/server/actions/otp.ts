"use server";

import { z } from "zod";

import { createOneTimePassword } from "@/lib/auth/otp";
import { sendOtpEmail } from "@/lib/email/auth";

const otpRequestSchema = z.object({
  email: z.string().email(),
});

export async function requestOtpAction(values: { email: string }) {
  const parsed = otpRequestSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false as const, error: "VALIDATION_ERROR" };
  }

  const { email } = parsed.data;
  const { code, expiresAt } = await createOneTimePassword(email);
  await sendOtpEmail({ email, code });

  return { success: true as const, expiresAt };
}
