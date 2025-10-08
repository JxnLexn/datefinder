import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import EmailProvider from "next-auth/providers/email";

import { verifyPassword } from "@/lib/auth/password";
import { verifyOneTimePassword } from "@/lib/auth/otp";
import { env } from "@/lib/env";
import { sendMagicLinkEmail } from "@/lib/email/auth";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE_NAME =
  process.env.NODE_ENV === "production"
    ? "__Secure-datefinder.session-token"
    : "datefinder.session-token";

function normaliseEmail(email: string) {
  return email.trim().toLowerCase();
}

async function ensureDisplayName(userId: string, provided?: string | null) {
  const existing = await prisma.user.findUnique({ where: { id: userId } });
  if (!existing) return;
  const displayName =
    provided?.trim() && provided.trim().length > 1
      ? provided.trim()
      : existing.displayName || existing.email.split("@")[0];

  if (existing.displayName !== displayName || existing.name !== displayName) {
    await prisma.user.update({
      where: { id: userId },
      data: {
        displayName,
        name: displayName,
      },
    });
  }
}

export const authConfig: NextAuthConfig = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "database",
    maxAge: 5_184_000,
    updateAge: 86_400,
  },
  trustHost: true,
  pages: {
    signIn: "/login",
    verifyRequest: "/login/verify",
  },
  cookies: {
    sessionToken: {
      name: SESSION_COOKIE_NAME,
      options: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
      },
    },
  },
  providers: [
    EmailProvider({
      id: "magic-link",
      name: "Magic Link",
      from: env.SMTP_FROM,
      maxAge: 15 * 60,
      sendVerificationRequest: async ({ identifier, url, expires }) => {
        await sendMagicLinkEmail({ email: identifier, url, expires });
      },
    }),
    Credentials({
      id: "email-otp",
      name: "Email-OTP",
      credentials: {
        email: { label: "E-Mail", type: "email" },
        code: { label: "Code", type: "text" },
      },
      authorize: async (credentials) => {
        const email = credentials?.email;
        const code = credentials?.code;
        if (!email || !code) return null;

        const verification = await verifyOneTimePassword(email, code);
        if (!verification.valid) {
          throw new Error(`otp_${verification.reason}`);
        }

        const normalizedEmail = normaliseEmail(email);
        let user = verification.user;

        if (!user) {
          const displayName = normalizedEmail.split("@")[0];
          user = await prisma.user.create({
            data: {
              email: normalizedEmail,
              emailVerified: new Date(),
              role: "USER",
              displayName,
              name: displayName,
            },
          });
        }

        return {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          role: user.role,
        };
      },
    }),
    Credentials({
      id: "admin-credentials",
      name: "Admin",
      credentials: {
        email: { label: "E-Mail", type: "email" },
        password: { label: "Passwort", type: "password" },
      },
      authorize: async (credentials) => {
        const email = credentials?.email;
        const password = credentials?.password;
        if (!email || !password) return null;

        const normalizedEmail = normaliseEmail(email);
        const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
        if (!user || user.role !== "ADMIN" || !user.passwordHash) {
          return null;
        }

        const isValid = await verifyPassword(password, user.passwordHash);
        if (!isValid) {
          return null;
        }

        await prisma.user.update({
          where: { id: user.id },
          data: {
            emailVerified: user.emailVerified ?? new Date(),
          },
        });

        return {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.displayName = user.displayName;
      } else if (!token.role && token.email) {
        const dbUser = await prisma.user.findUnique({ where: { email: token.email } });
        if (dbUser) {
          token.id = dbUser.id;
          token.role = dbUser.role;
          token.displayName = dbUser.displayName;
        }
      }
      return token;
    },
    async session({ session, token, user }) {
      const baseUser =
        user ??
        (token.id
          ? await prisma.user.findUnique({ where: { id: token.id } })
          : session.user?.email
            ? await prisma.user.findUnique({ where: { email: session.user.email } })
            : null);

      if (baseUser && session.user) {
        session.user = {
          id: baseUser.id,
          email: baseUser.email,
          displayName: baseUser.displayName,
          role: baseUser.role,
        };
      }

      return session;
    },
    async signIn({ user, account }) {
      if (!user?.email) return false;
      if (account?.provider === "magic-link") {
        return true;
      }
      return true;
    },
  },
  events: {
    createUser: async ({ user }) => {
      await ensureDisplayName(user.id, user.name ?? user.email?.split("@")[0]);
    },
    linkAccount: async ({ user }) => {
      if (user.emailVerified === null) {
        await prisma.user.update({
          where: { id: user.id },
          data: { emailVerified: new Date() },
        });
      }
    },
  },
  secret: env.NEXTAUTH_SECRET,
};

export const { handlers: authHandlers, auth, signIn, signOut } = NextAuth(authConfig);
