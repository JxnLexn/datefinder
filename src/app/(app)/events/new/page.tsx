import { redirect } from "next/navigation";

import { CreateEventForm } from "@/components/events/create-event-form";
import { getCurrentUser } from "@/server/auth";

export const metadata = {
  title: "Event erstellen",
};

export default async function NewEventPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
      <div className="mb-8 space-y-2">
        <h1 className="text-foreground text-3xl font-semibold">Neues Event erstellen</h1>
        <p className="text-muted-foreground">
          Definiere dein Event, lade Teilnehmende ein und lasse Datefinder den besten Slot
          finden.
        </p>
      </div>
      <CreateEventForm />
    </div>
  );
}
