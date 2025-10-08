"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { formatISO } from "date-fns";
import { Plus, Trash2 } from "lucide-react";
import { z } from "zod";

import { createEventAction } from "@/server/actions/events";
import { eventFormSchema, type EventFormInput } from "@/server/validators/event";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";

const tzOptions = [
  "Europe/Berlin",
  "Europe/Vienna",
  "Europe/Zurich",
  "Europe/Paris",
  "UTC",
];

const slotTypeOptions = [
  { value: "SEGMENT", label: "Segment" },
  { value: "CUSTOM", label: "Benutzerdefiniert" },
];

const segmentOptions = [
  { value: "MORNING", label: "Vormittag (09–12 Uhr)" },
  { value: "AFTERNOON", label: "Nachmittag (12–17 Uhr)" },
  { value: "EVENING", label: "Abend (17–22 Uhr)" },
];

const defaultValues: EventFormInput = {
  title: "",
  description: "",
  location: "",
  timezone: "Europe/Berlin",
  durationMinutes: 60,
  votingOpensAt: new Date(),
  votingClosesAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3),
  allowGuests: true,
  requireLogin: false,
  voteVisibility: "HIDDEN",
  visibleAfterOwnVote: false,
  allowMaybe: true,
  allowMaybeComments: true,
  allowPasscode: false,
  passcode: "",
  slots: [
    {
      slotType: "SEGMENT",
      segment: "MORNING",
      date: new Date(Date.now() + 1000 * 60 * 60 * 24),
    },
  ],
};

const formSchema = eventFormSchema.extend({
  votingOpensAt: z.union([z.string(), z.coerce.date()]),
  votingClosesAt: z.union([z.string(), z.coerce.date()]),
  slots: z.array(
    z.object({
      slotType: z.enum(["SEGMENT", "CUSTOM"] as const),
      segment: z.enum(["MORNING", "AFTERNOON", "EVENING"] as const).optional(),
      date: z.union([z.string(), z.coerce.date()]).optional(),
      startAt: z.union([z.string(), z.coerce.date()]).optional(),
      endAt: z.union([z.string(), z.coerce.date()]).optional(),
    }),
  ),
});

type CreateEventFormValues = z.infer<typeof formSchema>;

function normalizeValues(values: CreateEventFormValues): EventFormInput {
  return {
    ...values,
    description: values.description || "",
    location: values.location || "",
    passcode: values.passcode || "",
    votingOpensAt: new Date(values.votingOpensAt as string | Date),
    votingClosesAt: new Date(values.votingClosesAt as string | Date),
    slots: values.slots.map((slot) => ({
      slotType: slot.slotType,
      segment: slot.segment,
      date: slot.date ? new Date(slot.date as string | Date) : undefined,
      startAt: slot.startAt ? new Date(slot.startAt as string | Date) : undefined,
      endAt: slot.endAt ? new Date(slot.endAt as string | Date) : undefined,
    })),
  };
}

export function CreateEventForm() {
  const { toast } = useToast();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [slotMode, setSlotMode] = useState<"SEGMENT" | "CUSTOM">("SEGMENT");

  const form = useForm<CreateEventFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  const slotsFieldArray = useFieldArray({
    control: form.control,
    name: "slots",
  });

  const handleSubmit = form.handleSubmit((values) => {
    const normalized = normalizeValues(values);
    startTransition(async () => {
      const result = await createEventAction(normalized);
      if (!result.success) {
        toast({ title: "Fehler", description: "Event konnte nicht angelegt werden." });
        return;
      }
      toast({
        title: "Event erstellt",
        description: "Teile jetzt den Link mit deinem Team.",
      });
      router.push(`/${result.eventSlug}`);
      router.refresh();
    });
  });

  const addSlot = () => {
    if (slotMode === "SEGMENT") {
      slotsFieldArray.append({
        slotType: "SEGMENT",
        segment: "MORNING",
        date: formatISO(new Date(), { representation: "date" }),
      });
    } else {
      const start = new Date();
      slotsFieldArray.append({
        slotType: "CUSTOM",
        startAt: formatISO(start).slice(0, 19),
        endAt: formatISO(new Date(start.getTime() + 60 * 60 * 1000)).slice(0, 19),
      });
    }
  };

  const slotItems = useMemo(() => slotsFieldArray.fields, [slotsFieldArray.fields]);

  return (
    <Form {...form}>
      <form className="space-y-8" onSubmit={handleSubmit}>
        <section className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Allgemeine Informationen</CardTitle>
              <CardDescription>
                Beschreibe dein Event und lege den Abstimmungszeitraum fest.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Titel</FormLabel>
                    <FormControl>
                      <Input placeholder="Team-Frühstück" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Beschreibung</FormLabel>
                    <FormControl>
                      <Textarea rows={4} placeholder="Optionale Details" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ort</FormLabel>
                    <FormControl>
                      <Input placeholder="z.B. Café Schiller" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="timezone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Zeitzone</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Zeitzone wählen" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {tzOptions.map((tz) => (
                          <SelectItem key={tz} value={tz}>
                            {tz}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="durationMinutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dauer (Minuten)</FormLabel>
                    <FormControl>
                      <Input type="number" min={15} step={15} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="votingOpensAt"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Abstimmung öffnet</FormLabel>
                    <FormControl>
                      <Input
                        type="datetime-local"
                        value={formatISO(new Date(field.value as string | Date)).slice(
                          0,
                          16,
                        )}
                        onChange={(event) => field.onChange(event.target.value)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="votingClosesAt"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Abstimmung schließt</FormLabel>
                    <FormControl>
                      <Input
                        type="datetime-local"
                        value={formatISO(new Date(field.value as string | Date)).slice(
                          0,
                          16,
                        )}
                        onChange={(event) => field.onChange(event.target.value)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Teilnahme & Datenschutz</CardTitle>
              <CardDescription>
                Lege fest, wer teilnehmen darf und welche Sichtbarkeit gilt.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6 md:grid-cols-2">
              <FormField
                control={form.control}
                name="allowGuests"
                render={({ field }) => (
                  <FormItem className="flex items-start justify-between gap-2 rounded-lg border p-4">
                    <div className="space-y-1">
                      <FormLabel>Gäste erlauben</FormLabel>
                      <FormDescription>
                        Teilnehmer ohne Account können als Gäste abstimmen.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="requireLogin"
                render={({ field }) => (
                  <FormItem className="flex items-start justify-between gap-2 rounded-lg border p-4">
                    <div className="space-y-1">
                      <FormLabel>Login erforderlich</FormLabel>
                      <FormDescription>
                        Nur eingeloggte Nutzer können teilnehmen.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="allowMaybe"
                render={({ field }) => (
                  <FormItem className="flex items-start justify-between gap-2 rounded-lg border p-4">
                    <div className="space-y-1">
                      <FormLabel>Möglichkeit &quot;Vielleicht&quot;</FormLabel>
                      <FormDescription>
                        Teilnehmer können &quot;Vielleicht&quot; wählen.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="visibleAfterOwnVote"
                render={({ field }) => (
                  <FormItem className="flex items-start justify-between gap-2 rounded-lg border p-4">
                    <div className="space-y-1">
                      <FormLabel>Ergebnisse nach eigener Stimme</FormLabel>
                      <FormDescription>
                        Teilnehmer sehen Ergebnisse erst nach eigener Stimmabgabe.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="voteVisibility"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Sichtbarkeit der Stimmen</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="HIDDEN">Nur Namen sichtbar</SelectItem>
                        <SelectItem value="AGGREGATED">Aggregierte Ergebnisse</SelectItem>
                        <SelectItem value="FULL">Alle Stimmen sichtbar</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="allowPasscode"
                render={({ field }) => (
                  <FormItem className="flex items-start justify-between gap-2 rounded-lg border p-4 md:col-span-2">
                    <div className="space-y-1">
                      <FormLabel>Event-Passcode</FormLabel>
                      <FormDescription>
                        Optionales Passwort für zusätzlichen Schutz des Events.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value ?? false}
                        onCheckedChange={(checked) => {
                          field.onChange(checked);
                          if (!checked) {
                            form.setValue("passcode", "");
                          }
                        }}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              {form.watch("allowPasscode") ? (
                <FormField
                  control={form.control}
                  name="passcode"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel>Passcode</FormLabel>
                      <FormControl>
                        <Input placeholder="Mindestens 4 Zeichen" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="space-y-1">
                <CardTitle>Slots</CardTitle>
                <CardDescription>
                  Füge Segmente oder individuelle Zeiträume hinzu, für die abgestimmt
                  werden soll.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Select
                  value={slotMode}
                  onValueChange={(value) => setSlotMode(value as "SEGMENT" | "CUSTOM")}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Slot-Typ" />
                  </SelectTrigger>
                  <SelectContent>
                    {slotTypeOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="button" onClick={addSlot} variant="outline">
                  <Plus className="mr-2 h-4 w-4" /> Slot hinzufügen
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {slotItems.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  Füge mindestens einen Slot hinzu.
                </p>
              ) : null}
              {slotItems.map((item, index) => {
                const slotType = form.watch(`slots.${index}.slotType` as const);
                return (
                  <div
                    key={item.id}
                    className="border-muted-foreground/40 flex flex-col gap-4 rounded-lg border p-4 md:flex-row md:items-end"
                  >
                    <div className="grid flex-1 gap-3 md:grid-cols-3">
                      <FormField
                        control={form.control}
                        name={`slots.${index}.slotType` as const}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Typ</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {slotTypeOptions.map((option) => (
                                  <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {slotType === "SEGMENT" ? (
                        <>
                          <FormField
                            control={form.control}
                            name={`slots.${index}.date` as const}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Datum</FormLabel>
                                <FormControl>
                                  <Input
                                    type="date"
                                    value={
                                      field.value
                                        ? formatISO(
                                            new Date(field.value as string | Date),
                                            { representation: "date" },
                                          )
                                        : ""
                                    }
                                    onChange={(event) =>
                                      field.onChange(event.target.value)
                                    }
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`slots.${index}.segment` as const}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Segment</FormLabel>
                                <Select
                                  onValueChange={field.onChange}
                                  value={field.value ?? "MORNING"}
                                >
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {segmentOptions.map((option) => (
                                      <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </>
                      ) : (
                        <>
                          <FormField
                            control={form.control}
                            name={`slots.${index}.startAt` as const}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Beginn</FormLabel>
                                <FormControl>
                                  <Input
                                    type="datetime-local"
                                    value={
                                      field.value
                                        ? (field.value as string).slice(0, 16)
                                        : ""
                                    }
                                    onChange={(event) =>
                                      field.onChange(event.target.value)
                                    }
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`slots.${index}.endAt` as const}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Ende</FormLabel>
                                <FormControl>
                                  <Input
                                    type="datetime-local"
                                    value={
                                      field.value
                                        ? (field.value as string).slice(0, 16)
                                        : ""
                                    }
                                    onChange={(event) =>
                                      field.onChange(event.target.value)
                                    }
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive self-end"
                      onClick={() => slotsFieldArray.remove(index)}
                    >
                      <Trash2 className="h-5 w-5" />
                    </Button>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </section>

        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => form.reset(defaultValues)}>
            Zurücksetzen
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? "Wird erstellt..." : "Event erstellen"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
