import { randomUUID } from "node:crypto";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { prisma } from "./prisma";
import type { UserRole } from "./types";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: UserRole;
    } & DefaultSession["user"];
  }

  interface User {
    role: UserRole;
  }
}

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60; // 30 dias

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma) as never,
  session: {
    strategy: "jwt",
    maxAge: SESSION_MAX_AGE_SECONDS,
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "Credenciales",
      credentials: {
        email: { label: "Correo electrónico", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(rawCredentials) {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
        });
        if (!user) return null;

        const isValid = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash
        );
        if (!isValid) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role as UserRole,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const sessionToken = randomUUID();
        const expires = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);

        await prisma.session.create({
          data: {
            sessionToken,
            userId: user.id!,
            expires,
          },
        });

        token.sub = user.id;
        token.role = user.role;
        token.sessionToken = sessionToken;
      }
      return token;
    },
    async session({ session, token }) {
      const sessionToken = token.sessionToken as string | undefined;
      if (sessionToken) {
        const dbSession = await prisma.session.findUnique({
          where: { sessionToken },
          include: { user: { select: { id: true, role: true, name: true, email: true } } },
        });

        if (dbSession && dbSession.expires > new Date()) {
          session.user.id = dbSession.user.id;
          session.user.role = dbSession.user.role as UserRole;
          session.user.name = dbSession.user.name;
          session.user.email = dbSession.user.email;
          return session;
        }
      }

      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.role = (token.role as UserRole) ?? "CLIENTE";
      }
      return session;
    },
  },
  events: {
    async signOut(message) {
      if ("token" in message && message.token?.sessionToken) {
        await prisma.session
          .delete({
            where: { sessionToken: String(message.token.sessionToken) },
          })
          .catch(() => {});
      }
    },
  },
});
