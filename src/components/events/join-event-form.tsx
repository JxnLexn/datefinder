"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { z } from "zod";

import { joinEventAction } from "@/server/actions/events";
import { joinEventSchema } from "@/server/validators/participant";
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

const formSchema = joinEventSchema.pick({
  displayName: true,
  email: true,
  passcode: true,
});

type JoinEventFormValues = z.infer<typeof formSchema>;

interface JoinEventFormProps {
  eventId: string;
  requirePasscode: boolean;
}

export function JoinEventForm({ eventId, requirePasscode }: JoinEventFormProps) {
  const { toast } = useToast();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const form = useForm<JoinEventFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      displayName: "",
      email: "",
      passcode: "",
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await joinEventAction({
        eventId,
        displayName: values.displayName,
        email: values.email,
        passcode: values.passcode,
      });
      if (!result.success) {
        const message =
          result.error === "INVALID_PASSCODE"
            ? "Der eingegebene Passcode ist falsch."
            : "Teilnahme nicht möglich.";
        toast({ title: "Fehler", description: message });
        return;
      }
      toast({
        title: "Erfolgreich beigetreten",
        description: "Du kannst jetzt abstimmen.",
      });
      router.refresh();
    });
  });

  return (
    <Form {...form}>
      <form className="space-y-4" onSubmit={onSubmit}>
        <FormField
          control={form.control}
          name="displayName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Anzeigename</FormLabel>
              <FormControl>
                <Input placeholder="Dein Name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>E-Mail (optional)</FormLabel>
              <FormControl>
                <Input type="email" placeholder="du@example.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {requirePasscode ? (
          <FormField
            control={form.control}
            name="passcode"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Passcode</FormLabel>
                <FormControl>
                  <Input type="password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : null}
        <Button type="submit" disabled={isPending} className="w-full">
          {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Teilnehmen
        </Button>
      </form>
    </Form>
  );
}
