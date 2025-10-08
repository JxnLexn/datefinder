"use client";

import { useState, useTransition } from "react";

import { generateCalendarFeedLinkAction } from "@/server/actions/calendar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { Loader2 } from "lucide-react";

export function CalendarFeedCard() {
  const { toast } = useToast();
  const [link, setLink] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const generate = () => {
    startTransition(async () => {
      const result = await generateCalendarFeedLinkAction();
      if (!result.success) {
        toast({ title: "Fehler", description: "Link konnte nicht erstellt werden." });
        return;
      }
      setLink(result.url);
      toast({ title: "Link erstellt", description: "Nutze ihn in deinem Kalender." });
    });
  };

  const copy = async () => {
    if (!link) return;
    await navigator.clipboard.writeText(link);
    toast({ title: "Kopiert", description: "Link in Zwischenablage." });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Kalender-Feed</CardTitle>
        <CardDescription>
          Abonniere deine finalisierten Termine in deinem Kalender.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="button" onClick={generate} disabled={isPending}>
            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Link generieren
          </Button>
          {link ? (
            <Button type="button" variant="outline" onClick={copy}>
              Kopieren
            </Button>
          ) : null}
        </div>
        {link ? <Input value={link} readOnly /> : null}
      </CardContent>
    </Card>
  );
}
