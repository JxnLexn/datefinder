"use client";

import { useState, useTransition } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { requestOtpAction } from "@/server/actions/otp";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const magicLinkSchema = z.object({
  email: z.string().email(),
});

const otpSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6, "Bitte 6 Ziffern eingeben"),
});

const adminSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export function LoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("magic");
  const [otpRequested, setOtpRequested] = useState(false);
  const [isPending, startTransition] = useTransition();

  const magicForm = useForm<z.infer<typeof magicLinkSchema>>({
    resolver: zodResolver(magicLinkSchema),
    defaultValues: { email: "" },
  });

  const otpForm = useForm<z.infer<typeof otpSchema>>({
    resolver: zodResolver(otpSchema),
    defaultValues: { email: "", code: "" },
  });

  const adminForm = useForm<z.infer<typeof adminSchema>>({
    resolver: zodResolver(adminSchema),
    defaultValues: { email: "", password: "" },
  });

  const handleMagicSubmit = magicForm.handleSubmit(async (values) => {
    startTransition(async () => {
      const result = await signIn("magic-link", {
        email: values.email,
        redirect: false,
        callbackUrl: "/dashboard",
      });

      if (result?.error) {
        toast({
          title: "Fehler",
          description: "Der Magic Link konnte nicht versendet werden.",
        });
      } else {
        toast({
          title: "E-Mail gesendet",
          description: "Bitte prüfe deine E-Mails und folge dem Link.",
        });
      }
    });
  });

  const handleOtpRequest = otpForm.handleSubmit(async (values) => {
    startTransition(async () => {
      const response = await requestOtpAction({ email: values.email });
      if (!response.success) {
        toast({ title: "Fehler", description: "Code konnte nicht gesendet werden." });
        return;
      }
      setOtpRequested(true);
      toast({
        title: "Code gesendet",
        description: "Der Einmalcode wurde an deine E-Mail-Adresse verschickt.",
      });
    });
  });

  const handleOtpVerify = otpForm.handleSubmit(async (values) => {
    startTransition(async () => {
      const result = await signIn("email-otp", {
        email: values.email,
        code: values.code,
        redirect: false,
      });
      if (result?.error) {
        toast({
          title: "Fehler",
          description: "Code konnte nicht verifiziert werden.",
        });
        return;
      }
      toast({ title: "Erfolg", description: "Du bist jetzt angemeldet." });
      router.push("/dashboard");
      router.refresh();
    });
  });

  const handleAdminSubmit = adminForm.handleSubmit(async (values) => {
    startTransition(async () => {
      const result = await signIn("admin-credentials", {
        email: values.email,
        password: values.password,
        redirect: false,
      });
      if (result?.error) {
        toast({ title: "Fehler", description: "Login fehlgeschlagen." });
        return;
      }
      toast({ title: "Willkommen", description: "Admin erfolgreich angemeldet." });
      router.push("/admin");
      router.refresh();
    });
  });

  return (
    <Card className="border-border/60 bg-card/80 w-full max-w-xl border shadow-lg">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-semibold">Anmelden</CardTitle>
        <CardDescription>
          Wähle deine bevorzugte Methode. Magic Link ist am schnellsten, alternativ kannst
          du einen Einmalcode nutzen.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="magic">Magic Link</TabsTrigger>
            <TabsTrigger value="otp">E-Mail-Code</TabsTrigger>
            <TabsTrigger value="admin">Admin</TabsTrigger>
          </TabsList>

          <TabsContent value="magic">
            <Form {...magicForm}>
              <form className="space-y-4" onSubmit={handleMagicSubmit}>
                <FormField
                  control={magicForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>E-Mail</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          autoComplete="email"
                          placeholder="du@example.com"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={isPending}>
                  {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Magic Link senden
                </Button>
              </form>
            </Form>
          </TabsContent>

          <TabsContent value="otp" className="space-y-4">
            <Form {...otpForm}>
              <form
                className="space-y-4"
                onSubmit={otpRequested ? handleOtpVerify : handleOtpRequest}
              >
                <FormField
                  control={otpForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>E-Mail</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          autoComplete="email"
                          placeholder="du@example.com"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {otpRequested ? (
                  <FormField
                    control={otpForm.control}
                    name="code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Code</FormLabel>
                        <FormControl>
                          <Input
                            inputMode="numeric"
                            maxLength={6}
                            placeholder="123456"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : null}
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    type={otpRequested ? "button" : "submit"}
                    variant="outline"
                    className="sm:flex-1"
                    disabled={isPending}
                    onClick={otpRequested ? handleOtpRequest : undefined}
                  >
                    {isPending && activeTab === "otp" && !otpRequested ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : null}
                    Code erneut senden
                  </Button>
                  <Button
                    type="submit"
                    className="sm:flex-1"
                    disabled={isPending || !otpRequested}
                  >
                    {isPending && otpRequested ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : null}
                    Mit Code anmelden
                  </Button>
                </div>
              </form>
            </Form>
          </TabsContent>

          <TabsContent value="admin">
            <Form {...adminForm}>
              <form className="space-y-4" onSubmit={handleAdminSubmit}>
                <FormField
                  control={adminForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>E-Mail</FormLabel>
                      <FormControl>
                        <Input type="email" autoComplete="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={adminForm.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Passwort</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          autoComplete="current-password"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={isPending}>
                  {isPending && activeTab === "admin" ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : null}
                  Admin anmelden
                </Button>
              </form>
            </Form>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
