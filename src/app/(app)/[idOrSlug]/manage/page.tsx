import { notFound, redirect } from "next/navigation";
import { EventStatus } from "@prisma/client";

import { FinalizeSlotButton } from "@/components/events/finalize-slot-button";
import { InviteParticipantForm } from "@/components/events/invite-participant-form";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  calculateSlotRanking,
  sortSlotsByPreference,
} from "@/server/services/event-ranking";
import { getEventByIdentifier } from "@/server/queries/events";
import { getCurrentUser } from "@/server/auth";
import { formatSlotLabel } from "@/lib/slots";

interface ManagePageProps {
  params: {
    idOrSlug: string;
  };
}

export default async function ManageEventPage({ params }: ManagePageProps) {
  const viewer = await getCurrentUser();
  const event = await getEventByIdentifier(params.idOrSlug);

  if (!event) {
    notFound();
  }

  if (!viewer) {
    redirect(`/login?callbackUrl=/${params.idOrSlug}/manage`);
  }

  const isOrganizer = event.participants.some(
    (participant) => participant.userId === viewer.id && participant.isOrganizer,
  );
  const isAdmin = viewer.role === "ADMIN";

  if (!isOrganizer && !isAdmin) {
    redirect(`/${event.slug ?? event.shortId}`);
  }

  const ranking = sortSlotsByPreference(calculateSlotRanking(event));

  const participantVoteStats = event.participants.map((participant) => {
    const votes = event.slots
      .flatMap((slot) => slot.votes)
      .filter((vote) => vote.participantId === participant.id);
    return {
      participant,
      votesCount: votes.length,
      pending: event.slots.length - votes.length,
    };
  });

  const pendingInvitations = event.invitations.filter((inv) => !inv.acceptedAt);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8">
      <section className="space-y-2">
        <h1 className="text-foreground text-3xl font-semibold">Eventverwaltung</h1>
        <p className="text-muted-foreground">
          Organisiere Teilnehmer, Einladungen und finale Auswahl.
        </p>
      </section>

      <section className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Ranking und Finalisierung</CardTitle>
            <CardDescription>
              Wähle einen Slot aus, um das Event abzuschließen.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {ranking.map((entry, index) => {
              const slot = event.slots.find((s) => s.id === entry.slotId)!;
              const labels = formatSlotLabel(
                slot,
                event.timezone,
                event.durationMinutes ?? undefined,
              );
              return (
                <div
                  key={slot.id}
                  className="border-muted-foreground/40 flex flex-col gap-3 rounded-md border p-4 md:flex-row md:items-center md:justify-between"
                >
                  <div>
                    <p className="text-muted-foreground text-sm">#{index + 1}</p>
                    <p className="text-foreground text-base font-semibold">
                      {labels.primary}
                    </p>
                    <p className="text-muted-foreground text-sm">{labels.secondary}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">Ja: {entry.yes}</Badge>
                    {event.allowMaybe ? (
                      <Badge variant="outline">Vielleicht: {entry.maybe}</Badge>
                    ) : null}
                    <Badge variant="outline">Nein: {entry.no}</Badge>
                    {entry.allHands ? <Badge variant="secondary">All hands</Badge> : null}
                    <FinalizeSlotButton
                      eventId={event.id}
                      slotId={slot.id}
                      disabled={event.status === EventStatus.FINALIZED}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Teilnehmer</CardTitle>
            <CardDescription>
              Überblick über Antworten und offenen Bedarf.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Teilnehmer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Votes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {participantVoteStats.map(({ participant, votesCount, pending }) => (
                  <TableRow key={participant.id}>
                    <TableCell className="text-foreground font-medium">
                      {participant.displayName}
                      {participant.isOrganizer ? (
                        <Badge variant="muted" className="ml-2">
                          Orga
                        </Badge>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      {votesCount === event.slots.length ? (
                        <Badge variant="secondary">Vollständig</Badge>
                      ) : (
                        <Badge variant="outline">Offen: {pending}</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {votesCount} / {event.slots.length}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Einladungen</CardTitle>
            <CardDescription>Offene Einladungen und Status.</CardDescription>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-4 text-sm">
            <InviteParticipantForm eventId={event.id} />
            <div className="space-y-1">
              <p>Offene Einladungen: {pendingInvitations.length}</p>
              <p>Gesamt versendet: {event.invitations.length}</p>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
