import { Heading, Hr, Link, Text } from "@react-email/components";

import { EmailLayout } from "@/emails/components/email-layout";

interface FinalizationEmailProps {
  eventTitle: string;
  summary: string;
  eventUrl: string;
}

export function FinalizationEmail({
  eventTitle,
  summary,
  eventUrl,
}: FinalizationEmailProps) {
  return (
    <EmailLayout preview={`Finaler Termin für "${eventTitle}"`}>
      <Heading as="h2">Finaler Termin</Heading>
      <Text>
        Der Termin für <strong>{eventTitle}</strong> steht fest:
      </Text>
      <Text>{summary}</Text>
      <Text>
        Details findest du unter <Link href={eventUrl}>{eventUrl}</Link>.
      </Text>
      <Hr />
      <Text style={{ fontSize: "12px", color: "#6b7280" }}>
        Die ICS-Datei findest du als Anhang oder direkt im Event.
      </Text>
    </EmailLayout>
  );
}
