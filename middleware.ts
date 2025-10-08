import createI18nMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";

import { routing } from "./src/i18n/routing";

const i18nMiddleware = createI18nMiddleware(routing);

export function middleware(request: NextRequest) {
  return i18nMiddleware(request);
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
