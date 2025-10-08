"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { z } from "zod";

import { sendInvitationAction } from "@/server/actions/invitations";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";

const formSchema = z.object({
  email: z.string().email(),
});

type InviteFormValues = z.infer<typeof formSchema>;

interface InviteParticipantFormProps {
  eventId: string;
}

export function InviteParticipantForm({ eventId }: InviteParticipantFormProps) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const form = useForm<InviteFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await sendInvitationAction({ eventId, email: values.email });
      if (!result.success) {
        toast({
          title: "Fehler",
          description: "Einladung konnte nicht versendet werden.",
        });
        return;
      }
      toast({ title: "Einladung versendet", description: `An ${values.email}` });
      form.reset();
    });
  });

  return (
    <Form {...form}>
      <form className="flex flex-col gap-3 sm:flex-row" onSubmit={onSubmit}>
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem className="flex-1">
              <FormLabel>E-Mail-Adresse</FormLabel>
              <FormControl>
                <Input type="email" placeholder="teilnehmer@example.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isPending} className="sm:self-end">
          {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Einladung senden
        </Button>
      </form>
    </Form>
  );
}
