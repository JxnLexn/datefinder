import { Heading, Hr, Link, Text } from "@react-email/components";

import { EmailLayout } from "@/emails/components/email-layout";

interface InvitationEmailProps {
  eventTitle: string;
  organizerName: string;
  inviteUrl: string;
  votingClosesAt: string;
}

export function InvitationEmail({
  eventTitle,
  organizerName,
  inviteUrl,
  votingClosesAt,
}: InvitationEmailProps) {
  return (
    <EmailLayout preview={`Einladung zu "${eventTitle}"`}>
      <Heading as="h2">Einladung zu {eventTitle}</Heading>
      <Text>Hallo,</Text>
      <Text>
        {organizerName} hat dich eingeladen, an der Terminfindung für{" "}
        <strong>{eventTitle}</strong> teilzunehmen.
      </Text>
      <Text>Die Abstimmung läuft bis {votingClosesAt}.</Text>
      <Text>
        <Link href={inviteUrl}>Jetzt abstimmen</Link>
      </Text>
      <Hr />
      <Text style={{ fontSize: "12px", color: "#6b7280" }}>
        Solltest du diese Einladung nicht erwartet haben, kannst du sie ignorieren.
      </Text>
    </EmailLayout>
  );
}
