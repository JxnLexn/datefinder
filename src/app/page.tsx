import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { CalendarCheck, Lock, MailCheck, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function HomePage() {
  const t = await getTranslations("app");
  const features = [
    {
      icon: <Sparkles className="h-6 w-6" aria-hidden="true" />,
      title: "Smarte Rankings",
      description: "Automatisches Ranking der besten Slots inklusive All-hands-Analyse.",
    },
    {
      icon: <MailCheck className="h-6 w-6" aria-hidden="true" />,
      title: "Magische Einladungen",
      description: "Magic Links, E-Mail-OTPs und Gastteilnahmen ohne App-Zwang.",
    },
    {
      icon: <Lock className="h-6 w-6" aria-hidden="true" />,
      title: "Datenschutz first",
      description: "Feingranulare Sichtbarkeitslevel, Event-Passcodes und Audit-Logs.",
    },
  ];

  return (
    <div className="flex flex-1 flex-col">
      <section className="from-background via-background to-muted relative isolate overflow-hidden bg-gradient-to-b">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(56,118,239,0.18),_transparent_50%)]" />
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-4 py-24 sm:px-8 lg:px-12">
          <Badge variant="muted" className="self-start">
            Beta-Version
          </Badge>
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div className="space-y-6">
              <h1 className="text-foreground text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                {t("title")}
              </h1>
              <p className="text-muted-foreground text-lg sm:text-xl">{t("tagline")}</p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg" className="h-12 px-8 text-base">
                  <Link href="/auth/login">
                    <CalendarCheck className="mr-2 h-5 w-5" aria-hidden="true" />
                    {t("cta")}
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="h-12 px-8 text-base"
                >
                  <Link href="#features">Mehr erfahren</Link>
                </Button>
              </div>
            </div>
            <Card className="border-primary/40 bg-background/70 border shadow-xl backdrop-blur">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                  <CalendarCheck className="h-5 w-5" aria-hidden="true" />
                  Übersicht behalten
                </CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground space-y-4 text-sm">
                <p>
                  Erhalte einen priorisierten Überblick über Einladungen, kommende Termine
                  und abgeschlossene Events – zentral an einem Ort.
                </p>
                <div className="bg-muted/60 rounded-lg border p-4">
                  <p className="text-foreground font-semibold">Heute</p>
                  <p className="text-muted-foreground text-sm">
                    Stimmen Sie für das Team-Frühstück ab. Die Abstimmung endet in 3
                    Stunden.
                  </p>
                </div>
                <div className="bg-muted/60 rounded-lg border p-4">
                  <p className="text-foreground font-semibold">Nächste Woche</p>
                  <p className="text-muted-foreground text-sm">
                    All-hands-Meeting wurde finalisiert und synchronisiert sich mit deinem
                    Kalender.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
      <section id="features" className="bg-background">
        <div className="mx-auto max-w-5xl px-4 py-24 sm:px-8 lg:px-12">
          <div className="mb-12 space-y-3 text-center">
            <p className="text-primary text-sm font-semibold tracking-[0.32em] uppercase">
              Features
            </p>
            <h2 className="text-foreground text-3xl font-semibold sm:text-4xl">
              Für alle Situationen gerüstet
            </h2>
            <p className="text-muted-foreground text-base">
              Datefinder vereint Terminfindung, Datenschutz und Automatisierung in einer
              modernen Oberfläche.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {features.map((feature) => (
              <Card
                key={feature.title}
                className="border-muted-foreground/20 h-full border"
              >
                <CardHeader className="space-y-2">
                  <div className="bg-primary/10 text-primary flex h-12 w-12 items-center justify-center rounded-full">
                    {feature.icon}
                  </div>
                  <CardTitle className="text-foreground text-lg font-semibold">
                    {feature.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground text-sm">
                  {feature.description}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
