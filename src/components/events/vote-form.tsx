"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { drainVoteQueue, enqueueVote } from "@/lib/offline/vote-queue";
import { submitVotesAction } from "@/server/actions/events";
import { voteSubmissionSchema } from "@/server/validators/event";

const formSchema = voteSubmissionSchema.pick({ votes: true });

type VoteFormValues = z.infer<typeof formSchema>;

interface VoteSlotView {
  id: string;
  primaryLabel: string;
  secondaryLabel: string;
  initialValue?: "YES" | "NO" | "MAYBE";
  comment?: string | null;
}

interface VoteFormProps {
  eventId: string;
  slots: VoteSlotView[];
  allowMaybe: boolean;
  allowComments: boolean;
  isVotingOpen: boolean;
}

export function VoteForm({
  eventId,
  slots,
  allowMaybe,
  allowComments,
  isVotingOpen,
}: VoteFormProps) {
  const { toast } = useToast();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const form = useForm<VoteFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      votes: slots.map((slot) => ({
        slotId: slot.id,
        value: slot.initialValue ?? "NO",
        comment: slot.comment ?? "",
      })),
    },
  });

  const { fields } = useFieldArray({ control: form.control, name: "votes" });

  useEffect(() => {
    const flushQueue = () => {
      startTransition(async () => {
        let synced = false;
        await drainVoteQueue(async (payload) => {
          synced = true;
          await submitVotesAction(payload);
        });
        if (synced) {
          toast({
            title: "Offline-Stimmen synchronisiert",
            description: "Deine zwischengespeicherten Stimmen wurden übermittelt.",
          });
          router.refresh();
        }
      });
    };

    flushQueue();
    window.addEventListener("online", flushQueue);
    return () => window.removeEventListener("online", flushQueue);
  }, [router, startTransition, toast]);

  const onSubmit = form.handleSubmit((values) => {
    const payload = {
      eventId,
      votes: values.votes.map((vote) => ({
        slotId: vote.slotId,
        value: vote.value,
        comment: allowComments ? vote.comment : undefined,
      })),
    };

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      startTransition(async () => {
        await enqueueVote(payload);
        toast({
          title: "Offline gespeichert",
          description: "Wir synchronisieren deine Stimmen, sobald du wieder online bist.",
        });
      });
      return;
    }

    startTransition(async () => {
      const result = await submitVotesAction(payload);
      if (!result.success) {
        const message =
          result.error === "VOTING_NOT_OPEN"
            ? "Die Abstimmung hat noch nicht begonnen."
            : result.error === "VOTING_CLOSED"
              ? "Die Abstimmung ist bereits geschlossen."
              : "Die Stimmen konnten nicht gespeichert werden.";
        toast({ title: "Fehler", description: message });
        return;
      }
      toast({
        title: "Stimmen gespeichert",
        description: "Danke für deine Rückmeldung.",
      });
      router.refresh();
    });
  });

  const setVote = (index: number, value: "YES" | "NO" | "MAYBE") => {
    form.setValue(`votes.${index}.value`, value, { shouldDirty: true });
  };

  return (
    <Form {...form}>
      <form className="space-y-4" onSubmit={onSubmit}>
        {fields.map((field, index) => {
          const slot = slots[index];
          return (
            <Card key={field.id} className="border-muted-foreground/40 border">
              <CardHeader className="flex flex-row items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-foreground text-lg font-semibold">
                    {slot.primaryLabel}
                  </CardTitle>
                  <p className="text-muted-foreground text-sm">{slot.secondaryLabel}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant={
                      form.watch(`votes.${index}.value`) === "YES" ? "default" : "outline"
                    }
                    onClick={() => setVote(index, "YES")}
                  >
                    👍 Ja
                  </Button>
                  {allowMaybe ? (
                    <Button
                      type="button"
                      variant={
                        form.watch(`votes.${index}.value`) === "MAYBE"
                          ? "default"
                          : "outline"
                      }
                      onClick={() => setVote(index, "MAYBE")}
                    >
                      🤔 Vielleicht
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant={
                      form.watch(`votes.${index}.value`) === "NO" ? "default" : "outline"
                    }
                    onClick={() => setVote(index, "NO")}
                  >
                    👎 Nein
                  </Button>
                </div>
              </CardHeader>
              {allowComments ? (
                <CardContent>
                  <FormField
                    control={form.control}
                    name={`votes.${index}.comment` as const}
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Textarea rows={2} placeholder="Optionale Notiz" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              ) : null}
            </Card>
          );
        })}
        <Button type="submit" disabled={isPending || !isVotingOpen} className="w-full">
          {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Stimmen speichern
        </Button>
        {!isVotingOpen ? (
          <p className="text-muted-foreground text-center text-sm">
            Die Abstimmung ist aktuell nicht geöffnet.
          </p>
        ) : null}
      </form>
    </Form>
  );
}
