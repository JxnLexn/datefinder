import { type ClassValue, clsx } from "clsx";
import slugify from "slugify";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const DEFAULT_TIMEZONE = "Europe/Berlin";
export const APP_NAME = "Datefinder";

export function toSlug(input: string) {
  return slugify(input, {
    lower: true,
    strict: true,
    locale: "de",
    trim: true,
  });
}
