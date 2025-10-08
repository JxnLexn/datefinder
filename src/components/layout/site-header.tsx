import Link from "next/link";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { Button } from "@/components/ui/button";
import { auth } from "@/auth";

export async function SiteHeader() {
  const session = await auth();
  const user = session?.user;

  return (
    <header className="border-border/70 bg-background/80 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-40 w-full border-b backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
        <Link
          href={user ? "/dashboard" : "/"}
          className="flex items-center gap-2 text-base font-semibold"
        >
          <span className="bg-primary/10 text-primary rounded-md px-2 py-1 text-sm">
            DF
          </span>
          <span>Datefinder</span>
        </Link>
        <nav className="text-muted-foreground flex items-center gap-2 text-sm">
          <Link href="/#features" className="hover:text-foreground hidden sm:inline-flex">
            Funktionen
          </Link>
          <Link href="/#kontakt" className="hover:text-foreground hidden sm:inline-flex">
            Kontakt
          </Link>
          {user ? (
            <div className="flex items-center gap-2">
              <Link href="/events/new" className="hidden sm:inline-flex">
                <Button size="sm" variant="ghost">
                  Event erstellen
                </Button>
              </Link>
              <SignOutButton />
            </div>
          ) : (
            <Button asChild size="sm">
              <Link href="/login">Anmelden</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
