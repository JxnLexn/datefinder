"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { finalizeEventAction } from "@/server/actions/events";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

interface FinalizeSlotButtonProps {
  eventId: string;
  slotId: string;
  disabled?: boolean;
}

export function FinalizeSlotButton({
  eventId,
  slotId,
  disabled,
}: FinalizeSlotButtonProps) {
  const { toast } = useToast();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={disabled || isPending}
      onClick={() =>
        startTransition(async () => {
          const result = await finalizeEventAction(eventId, slotId);
          if (!result.success) {
            toast({
              title: "Fehler",
              description: "Event konnte nicht finalisiert werden.",
            });
            return;
          }
          toast({
            title: "Event finalisiert",
            description: "Teilnehmer werden informiert.",
          });
          router.refresh();
        })
      }
    >
      {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
      Finalisieren
    </Button>
  );
}
