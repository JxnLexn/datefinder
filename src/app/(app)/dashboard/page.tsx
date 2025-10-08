import Link from "next/link";
import { redirect } from "next/navigation";

import { CalendarFeedCard } from "@/components/dashboard/calendar-feed-card";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/server/auth";
import { getDashboardData } from "@/server/queries/dashboard";
import { format } from "date-fns";
import { de } from "date-fns/locale";

export const metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const data = await getDashboardData(user.id);

  const renderInvitation = (entry: (typeof data.invitations)[number]) => (
    <Card key={entry.eventId} className="border-muted-foreground/40 border">
      <CardHeader>
        <CardTitle className="text-foreground text-lg font-semibold">
          {entry.title}
        </CardTitle>
        <CardDescription>
          Abstimmung endet am {format(entry.votingClosesAt, "PPPp", { locale: de })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex items-center justify-between">
        <Badge variant="muted">Offen</Badge>
        <Button asChild size="sm">
          <Link href={`/${entry.slug ?? entry.shortId}`}>Abstimmen</Link>
        </Button>
      </CardContent>
    </Card>
  );

  const renderFinal = (entry: (typeof data.upcoming)[number]) => (
    <Card key={entry.eventId} className="border-muted-foreground/30 border">
      <CardHeader>
        <CardTitle className="text-foreground text-lg font-semibold">
          {entry.title}
        </CardTitle>
        <CardDescription>
          {entry.finalStart && entry.finalEnd
            ? `${format(entry.finalStart, "PPPp", { locale: de })} – ${format(entry.finalEnd, "p", { locale: de })}`
            : "Zeitfenster wird noch abgestimmt"}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex items-center justify-between">
        <Badge variant="secondary">Finalisiert</Badge>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href={`/${entry.slug ?? entry.shortId}`}>Details ansehen</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <div className="mb-8 space-y-2">
        <h1 className="text-foreground text-3xl font-semibold">
          Hallo {user.displayName}
        </h1>
        <p className="text-muted-foreground">
          Behalte offene Abstimmungen und finale Termine im Blick.
        </p>
        <CalendarFeedCard />
      </div>

      <Tabs defaultValue="invitations">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="invitations">Einladungen</TabsTrigger>
          <TabsTrigger value="upcoming">Kommend</TabsTrigger>
          <TabsTrigger value="past">Vorbei</TabsTrigger>
        </TabsList>

        <TabsContent value="invitations" className="mt-6 space-y-4">
          {data.invitations.length > 0 ? (
            data.invitations.map(renderInvitation)
          ) : (
            <EmptyState
              title="Keine offenen Einladungen"
              description="Du hast alle Abstimmungen erledigt."
              action={
                <Button asChild>
                  <Link href="/events/new">Neues Event starten</Link>
                </Button>
              }
            />
          )}
        </TabsContent>

        <TabsContent value="upcoming" className="mt-6 space-y-4">
          {data.upcoming.length > 0 ? (
            data.upcoming.map(renderFinal)
          ) : (
            <EmptyState
              title="Keine kommenden Termine"
              description="Sobald ein Event finalisiert wird, erscheint es hier."
            />
          )}
        </TabsContent>

        <TabsContent value="past" className="mt-6 space-y-4">
          {data.past.length > 0 ? (
            data.past.map(renderFinal)
          ) : (
            <EmptyState
              title="Noch keine vergangenen Termine"
              description="Abgeschlossene Events werden dir hier angezeigt."
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
