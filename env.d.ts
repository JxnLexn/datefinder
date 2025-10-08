/// <reference types="next" />
/// <reference types="next/image-types/global" />

declare namespace NodeJS {
  interface ProcessEnv {
    DATABASE_URL: string;
    NEXTAUTH_SECRET: string;
    NEXTAUTH_URL: string;
    SMTP_HOST: string;
    SMTP_PORT: string;
    SMTP_USER: string;
    SMTP_PASSWORD: string;
    SMTP_FROM: string;
    ADMIN_EMAIL: string;
    ADMIN_PASSWORD: string;
    INVITE_TOKEN_TTL_MINUTES?: string;
    EVENT_PASSCODE_SALT?: string;
    CRON_SECRET?: string;
  }
}

declare module "*.mdx" {
  import type { MDXProps } from "mdx/types";

  const MDXComponent: (props: MDXProps) => JSX.Element;
  export default MDXComponent;
}
