"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

interface ShareControlsProps {
  shareUrl: string;
}

export function ShareControls({ shareUrl }: ShareControlsProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast({
        title: "Kopiert",
        description: "Der Link wurde in die Zwischenablage kopiert.",
      });
      setTimeout(() => setCopied(false), 3_000);
    } catch {
      toast({ title: "Fehler", description: "Link konnte nicht kopiert werden." });
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button asChild variant="outline" size="sm">
        <a href={shareUrl} target="_blank" rel="noreferrer">
          Link öffnen
        </a>
      </Button>
      <Button variant="outline" size="sm" onClick={copy}>
        {copied ? "Kopiert" : "Link kopieren"}
      </Button>
    </div>
  );
}
