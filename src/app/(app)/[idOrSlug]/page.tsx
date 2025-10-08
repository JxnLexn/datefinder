import Link from "next/link";
import { notFound } from "next/navigation";
import { EventStatus, VoteVisibility } from "@prisma/client";
import { formatRelative, isAfter, isBefore } from "date-fns";

import { JoinEventForm } from "@/components/events/join-event-form";
import { VoteForm } from "@/components/events/vote-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ShareControls } from "@/components/events/share-controls";
import {
  calculateSlotRanking,
  sortSlotsByPreference,
} from "@/server/services/event-ranking";
import { getEventByIdentifier } from "@/server/queries/events";
import { getCurrentUser } from "@/server/auth";
import { getGuestParticipantId } from "@/lib/cookies";
import { de } from "date-fns/locale";
import { formatSlotLabel } from "@/lib/slots";

interface EventPageProps {
  params: {
    idOrSlug: string;
  };
}

export default async function EventPage({ params }: EventPageProps) {
  const viewer = await getCurrentUser();
  const event = await getEventByIdentifier(params.idOrSlug);

  if (!event) {
    notFound();
  }

  const guestParticipantId = getGuestParticipantId(event.id);
  const viewerParticipant = event.participants.find((participant) => {
    if (viewer && participant.userId === viewer.id) return true;
    if (!viewer && guestParticipantId && participant.id === guestParticipantId)
      return true;
    return false;
  });

  const participantVotes = new Map<string, string>();
  event.slots.forEach((slot) => {
    slot.votes.forEach((vote) => {
      if (viewerParticipant && vote.participantId === viewerParticipant.id) {
        participantVotes.set(slot.id, vote.value);
      }
    });
  });

  const viewerHasVotes = participantVotes.size > 0;
  const canManage =
    !!viewer &&
    (viewer.role === "ADMIN" ||
      event.participants.some((p) => p.userId === viewer.id && p.isOrganizer));

  const now = new Date();
  const votingOpen =
    event.status === EventStatus.OPEN &&
    !isBefore(now, event.votingOpensAt) &&
    !isAfter(now, event.votingClosesAt);

  const allowVoting = votingOpen && !(!viewer && event.requireLogin);

  const ranking = calculateSlotRanking(event);
  const sortedRanking = sortSlotsByPreference(ranking);

  const showAggregated =
    canManage ||
    (event.voteVisibility !== VoteVisibility.HIDDEN &&
      (!event.visibleAfterOwnVote || viewerHasVotes));

  const showFullMatrix =
    canManage ||
    (event.voteVisibility === VoteVisibility.FULL &&
      (!event.visibleAfterOwnVote || viewerHasVotes));

  const finalSelectionSlot = event.finalSelection
    ? event.slots.find((slot) => slot.id === event.finalSelection?.eventSlotId)
    : null;

  const slotsForVoting = event.slots.map((slot) => {
    const labels = formatSlotLabel(
      slot,
      event.timezone,
      event.durationMinutes ?? undefined,
    );
    return {
      id: slot.id,
      primaryLabel: labels.primary,
      secondaryLabel: labels.secondary,
      initialValue: participantVotes.get(slot.id) as "YES" | "NO" | "MAYBE" | undefined,
      comment:
        slot.votes.find(
          (vote) => viewerParticipant && vote.participantId === viewerParticipant.id,
        )?.comment ?? undefined,
    };
  });

  const shareUrl = `${process.env.NEXTAUTH_URL ?? "https://datefinder.jxnlexn.de"}/${event.slug ?? event.shortId}`;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8">
      <section className="grid gap-6 lg:grid-cols-[2fr,1fr]">
        <Card className="border-muted-foreground/40 border">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Badge variant="secondary">{event.status}</Badge>
              <Badge variant="outline">{event.shortId}</Badge>
            </div>
            <CardTitle className="text-foreground text-2xl font-semibold">
              {event.title}
            </CardTitle>
            {event.description ? (
              <CardDescription>{event.description}</CardDescription>
            ) : null}
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-3 text-sm">
            <p>
              Abstimmung möglich bis{" "}
              {formatRelative(event.votingClosesAt, new Date(), { locale: de })}
            </p>
            <div className="text-muted-foreground flex items-center gap-2 text-sm">
              <span className="text-foreground font-medium">Zeitzone:</span>
              <span>{event.timezone}</span>
            </div>
            {event.location ? (
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <span className="text-foreground font-medium">Ort:</span>
                <span>{event.location}</span>
              </div>
            ) : null}
            <ShareControls shareUrl={shareUrl} />
          </CardContent>
        </Card>

        <Card className="border-primary/30 bg-primary/5 border">
          <CardHeader>
            <CardTitle>Teilnahme</CardTitle>
            <CardDescription>
              {viewerParticipant
                ? "Du nimmst an diesem Event teil."
                : event.requireLogin
                  ? "Bitte melde dich an, um teilzunehmen."
                  : "Trage dich ein, um teilzunehmen."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {viewer ? (
              <div className="border-muted-foreground/40 bg-background rounded-md border px-3 py-2 text-sm">
                Angemeldet als{" "}
                <span className="text-foreground font-semibold">
                  {viewer.displayName}
                </span>
              </div>
            ) : null}
            {!viewerParticipant && !viewer ? (
              event.requireLogin ? (
                <Button asChild className="w-full">
                  <Link href="/login">Jetzt anmelden</Link>
                </Button>
              ) : event.allowGuests ? (
                <JoinEventForm
                  eventId={event.id}
                  requirePasscode={!!event.passcodeHash}
                />
              ) : (
                <p className="text-muted-foreground text-sm">
                  Dieses Event erlaubt nur eingeloggte Teilnehmende.
                </p>
              )
            ) : null}
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-foreground text-xl font-semibold">Abstimmung</h2>
          <p className="text-muted-foreground text-sm">
            {votingOpen
              ? `Geöffnet bis ${event.votingClosesAt.toLocaleString("de-DE")}`
              : "Aktuell nicht geöffnet"}
          </p>
        </div>

        {viewerParticipant ? (
          <VoteForm
            eventId={event.id}
            slots={slotsForVoting}
            allowMaybe={event.allowMaybe}
            allowComments={false}
            isVotingOpen={allowVoting}
          />
        ) : (
          <EmptyState
            title="Noch keine Teilnahme"
            description={
              event.requireLogin
                ? "Melde dich an, um abzustimmen."
                : "Trage dich ein, um abzustimmen."
            }
            action={
              event.requireLogin ? (
                <Button asChild>
                  <Link href="/login">Anmelden</Link>
                </Button>
              ) : undefined
            }
          />
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-foreground text-xl font-semibold">Ergebnisse</h2>
          {event.visibleAfterOwnVote && !viewerHasVotes && !canManage ? (
            <span className="text-muted-foreground text-sm">
              Ergebnisse werden nach eigener Stimmabgabe sichtbar.
            </span>
          ) : null}
        </div>

        {event.status === EventStatus.FINALIZED && finalSelectionSlot ? (
          <Card className="border border-emerald-400/40 bg-emerald-50/5">
            <CardHeader>
              <CardTitle>Finaler Termin</CardTitle>
              <CardDescription>
                {
                  formatSlotLabel(
                    finalSelectionSlot,
                    event.timezone,
                    event.durationMinutes ?? undefined,
                  ).primary
                }{" "}
                ·{" "}
                {
                  formatSlotLabel(
                    finalSelectionSlot,
                    event.timezone,
                    event.durationMinutes ?? undefined,
                  ).secondary
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild size="sm" variant="outline">
                <Link href={`/${event.slug ?? event.shortId}/ics`}>
                  ICS herunterladen
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {showAggregated ? (
          <Card>
            <CardHeader>
              <CardTitle>Ranking</CardTitle>
              <CardDescription>Sortiert nach besten Übereinstimmungen.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {sortedRanking.map((entry, index) => {
                const slot = event.slots.find((s) => s.id === entry.slotId)!;
                const labels = formatSlotLabel(
                  slot,
                  event.timezone,
                  event.durationMinutes ?? undefined,
                );
                return (
                  <div
                    key={entry.slotId}
                    className="border-muted-foreground/30 flex flex-col gap-2 rounded-md border p-4 md:flex-row md:items-center md:justify-between"
                  >
                    <div>
                      <p className="text-muted-foreground text-sm">#{index + 1}</p>
                      <p className="text-foreground text-base font-semibold">
                        {labels.primary}
                      </p>
                      <p className="text-muted-foreground text-sm">{labels.secondary}</p>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <Badge variant="outline">Ja: {entry.yes}</Badge>
                      {event.allowMaybe ? (
                        <Badge variant="outline">Vielleicht: {entry.maybe}</Badge>
                      ) : null}
                      <Badge variant="outline">Nein: {entry.no}</Badge>
                      {entry.pending > 0 ? (
                        <Badge variant="muted">Offen: {entry.pending}</Badge>
                      ) : null}
                      {entry.allHands ? (
                        <Badge variant="secondary">All hands</Badge>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ) : (
          <EmptyState
            title="Ergebnisse verborgen"
            description="Sichtbar sobald du abgestimmt hast."
          />
        )}

        {showFullMatrix ? (
          <Card>
            <CardHeader>
              <CardTitle>Detailansicht</CardTitle>
              <CardDescription>Alle Stimmen pro Teilnehmer.</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="min-w-full table-auto border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="bg-muted text-muted-foreground border-b px-3 py-2 text-left text-xs font-semibold tracking-wide uppercase">
                      Teilnehmer
                    </th>
                    {event.slots.map((slot) => {
                      const labels = formatSlotLabel(
                        slot,
                        event.timezone,
                        event.durationMinutes ?? undefined,
                      );
                      return (
                        <th
                          key={slot.id}
                          className="bg-muted text-muted-foreground border-b px-3 py-2 text-left text-xs font-semibold tracking-wide uppercase"
                        >
                          <div>{labels.primary}</div>
                          <div className="text-[11px] opacity-80">{labels.secondary}</div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {event.participants.map((participant) => (
                    <tr key={participant.id} className="border-b">
                      <td className="text-foreground px-3 py-2 text-sm font-medium">
                        {participant.displayName}
                        {participant.isOrganizer ? (
                          <Badge variant="muted" className="ml-2">
                            Orga
                          </Badge>
                        ) : null}
                      </td>
                      {event.slots.map((slot) => {
                        const vote = slot.votes.find(
                          (v) => v.participantId === participant.id,
                        );
                        const symbol =
                          vote?.value === "YES"
                            ? "✅"
                            : vote?.value === "MAYBE"
                              ? "🤔"
                              : vote?.value === "NO"
                                ? "⛔"
                                : "—";
                        return (
                          <td key={slot.id} className="px-3 py-2 text-center text-sm">
                            {symbol}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        ) : null}
      </section>

      {canManage ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-foreground text-xl font-semibold">Orga</h2>
            <Button asChild size="sm" variant="outline">
              <Link href={`/${event.slug ?? event.shortId}/manage`}>Verwalten</Link>
            </Button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
