import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Inter } from "next/font/google";

import { ThemeProvider } from "@/components/providers/theme-provider";
import { ServiceWorkerRegister } from "@/components/providers/service-worker-register";
import { Toaster } from "@/components/ui/toaster";
import { SiteHeader } from "@/components/layout/site-header";
import "@/lib/polyfills";
import { APP_NAME } from "@/lib/utils";

import "./globals.css";

const fontSans = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://datefinder.jxnlexn.de"),
  title: {
    default: APP_NAME,
    template: `%s – ${APP_NAME}`,
  },
  description:
    "Datefinder erleichtert Gruppen die Terminfindung mit Datenschutz, E-Mail-Einladungen und smarter Auswertung.",
  keywords: [
    "Terminfindung",
    "Verfügbarkeiten",
    "Gruppenplanung",
    "Datefinder",
    "Doodle Alternative",
  ],
  applicationName: APP_NAME,
  authors: [{ name: APP_NAME }],
  manifest: "/manifest.json",
  openGraph: {
    title: APP_NAME,
    description:
      "Finde schnell und sicher gemeinsame Termine mit Datefinder – optimiert für Teams und Freundeskreise.",
    type: "website",
    locale: "de_DE",
    url: "https://datefinder.jxnlexn.de",
  },
  twitter: {
    card: "summary_large_image",
    title: APP_NAME,
    description:
      "Finde schnell und sicher gemeinsame Termine mit Datefinder – optimiert für Teams und Freundeskreise.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { color: "#ffffff", media: "(prefers-color-scheme: light)" },
    { color: "#101828", media: "(prefers-color-scheme: dark)" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning>
      <body
        className={`${fontSans.variable} bg-background min-h-screen font-sans text-base antialiased`}
      >
        <NextIntlClientProvider
          locale={locale}
          messages={messages}
          timeZone="Europe/Berlin"
        >
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            <div className="bg-background text-foreground flex min-h-screen flex-col">
              <SiteHeader />
              <main className="flex flex-1 flex-col">{children}</main>
            </div>
            <ServiceWorkerRegister />
            <Toaster />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
