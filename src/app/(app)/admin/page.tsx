import { notFound, redirect } from "next/navigation";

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
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Admin",
};

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "ADMIN") {
    notFound();
  }

  const [users, events, auditLogs] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.event.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
      include: { actor: true, event: true },
    }),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8">
      <h1 className="text-foreground text-3xl font-semibold">Admin Dashboard</h1>

      <Card>
        <CardHeader>
          <CardTitle>Benutzer</CardTitle>
          <CardDescription>Letzte Accounts.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>E-Mail</TableHead>
                <TableHead>Rolle</TableHead>
                <TableHead>Registriert</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>{entry.displayName}</TableCell>
                  <TableCell>{entry.email}</TableCell>
                  <TableCell>{entry.role}</TableCell>
                  <TableCell>{entry.createdAt.toLocaleDateString("de-DE")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Events</CardTitle>
          <CardDescription>Neueste Events im System.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Titel</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Abstimmung Ende</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((event) => (
                <TableRow key={event.id}>
                  <TableCell>{event.title}</TableCell>
                  <TableCell>{event.status}</TableCell>
                  <TableCell>{event.votingClosesAt.toLocaleString("de-DE")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Audit Log</CardTitle>
          <CardDescription>Letzte Aktionen.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="border-muted-foreground/30 bg-muted/30 rounded-md border px-3 py-2"
            >
              <div className="text-muted-foreground flex items-center justify-between text-sm">
                <span>{log.createdAt.toLocaleString("de-DE")}</span>
                <span>{log.action}</span>
              </div>
              <div className="text-foreground text-sm">
                {log.actor ? log.actor.displayName : "System"} ⇒{" "}
                {log.event ? log.event.title : "System"}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
