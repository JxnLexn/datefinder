import { Heading, Link, Text } from "@react-email/components";

import { env } from "@/lib/env";
import { renderEmail } from "@/lib/email/render";
import { EmailLayout } from "@/emails/components/email-layout";
import { getMailer } from "./mailer";

function MagicLinkEmail({ url, expiresAt }: { url: string; expiresAt: string }) {
  return (
    <EmailLayout preview="Dein Magic Link für Datefinder">
      <Heading as="h2">Anmeldung</Heading>
      <Text>Hallo,</Text>
      <Text>
        mit diesem Link kannst du dich bei <strong>Datefinder</strong> anmelden:
      </Text>
      <Text>
        <Link href={url}>{url}</Link>
      </Text>
      <Text>Der Link ist gültig bis {expiresAt}.</Text>
    </EmailLayout>
  );
}

const APP_DISPLAY_NAME = "Datefinder";

export async function sendMagicLinkEmail({
  email,
  url,
  expires,
}: {
  email: string;
  url: string;
  expires: Date;
}) {
  const transporter = getMailer();
  const formattedExpires = new Intl.DateTimeFormat("de-DE", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(expires);
  const { html, text } = renderEmail(
    <MagicLinkEmail url={url} expiresAt={formattedExpires} />,
  );

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: email,
    subject: `${APP_DISPLAY_NAME}: Dein Magic Link`,
    text,
    html,
  });
}

export async function sendOtpEmail({ email, code }: { email: string; code: string }) {
  const transporter = getMailer();

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: email,
    subject: `${APP_DISPLAY_NAME}: Dein Einmalcode`,
    text: `Hallo,\n\nhier ist dein sechsstelliger Code: ${code}\nDer Code ist 10 Minuten gültig.\n\nViele Grüße\n${APP_DISPLAY_NAME}`,
    html: `<p>Hallo,</p><p>hier ist dein sechsstelliger Code:</p><p style="font-size:24px;font-weight:600;letter-spacing:8px;">${code}</p><p>Der Code ist 10 Minuten gültig.</p><p>Viele Grüße<br/>${APP_DISPLAY_NAME}</p>`,
  });
}
