import type { Attachment } from "nodemailer/lib/mailer";

import { InvitationEmail } from "@/emails/invitation-email";
import { FinalizationEmail } from "@/emails/finalization-email";
import { renderEmail } from "@/lib/email/render";
import { env } from "@/lib/env";

import { getMailer } from "./mailer";

interface InvitationParams {
  email: string;
  eventTitle: string;
  organizerName: string;
  inviteUrl: string;
  votingClosesAt: string;
}

export async function sendInvitationEmail(params: InvitationParams) {
  const transporter = getMailer();
  const { html, text } = renderEmail(
    <InvitationEmail
      eventTitle={params.eventTitle}
      organizerName={params.organizerName}
      inviteUrl={params.inviteUrl}
      votingClosesAt={params.votingClosesAt}
    />,
  );

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: params.email,
    subject: `Einladung: ${params.eventTitle}`,
    html,
    text,
  });
}

interface FinalizationParams {
  email: string;
  eventTitle: string;
  summary: string;
  eventUrl: string;
  attachments?: Attachment[];
}

export async function sendFinalizationEmail(params: FinalizationParams) {
  const transporter = getMailer();
  const { html, text } = renderEmail(
    <FinalizationEmail
      eventTitle={params.eventTitle}
      summary={params.summary}
      eventUrl={params.eventUrl}
    />,
  );

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: params.email,
    subject: `Finalisiert: ${params.eventTitle}`,
    html,
    text,
    attachments: params.attachments,
  });
}
