import { render } from "@react-email/render";
import type { ReactElement } from "react";

export function renderEmail(component: ReactElement) {
  const html = render(component, { pretty: true });
  const text = render(component, { plainText: true });
  return { html, text };
}
