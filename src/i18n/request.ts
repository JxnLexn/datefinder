import { getRequestConfig } from "next-intl/server";
import { notFound } from "next/navigation";

import { routing } from "./routing";

const dictionaries = {
  de: () => import("@/messages/de.json").then((module) => module.default),
  en: () => import("@/messages/en.json").then((module) => module.default),
} as const;

export default getRequestConfig(async ({ locale }) => {
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
    notFound();
  }

  return {
    messages: await dictionaries[locale as keyof typeof dictionaries](),
    locale,
    timeZone: "Europe/Berlin",
  };
});
