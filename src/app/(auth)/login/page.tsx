import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth/login-form";
import { getCurrentSession } from "@/server/auth";

export const metadata = {
  title: "Anmelden",
};

export default async function LoginPage() {
  const session = await getCurrentSession();
  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-5xl flex-col items-center justify-center px-4 py-16">
      <div className="space-y-4 text-center">
        <h1 className="text-3xl font-semibold">Willkommen zurück</h1>
        <p className="text-muted-foreground">
          Melde dich an, um Events zu verwalten, Einladungen zu beantworten und deinen
          Kalender zu synchronisieren.
        </p>
      </div>
      <div className="mt-8 w-full max-w-xl">
        <LoginForm />
      </div>
    </div>
  );
}
