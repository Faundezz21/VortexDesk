import { Suspense } from "react";
import { redirect } from "next/navigation";
import { KbClient, type KbItem } from "@/components/kb/kb-client";
import { AppShell } from "@/components/layout/app-shell";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { UserRole } from "@/lib/types";

export default async function KbPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const canEdit =
    session.user.role === "AGENTE" || session.user.role === "ADMIN";

  const articles = await prisma.kbArticle.findMany({
    where: { published: true },
    orderBy: { createdAt: "desc" },
  });

  const items: KbItem[] = articles.map((a) => ({
    id: a.id,
    title: a.title,
    category: a.category,
    content: a.content,
    createdAt: a.createdAt.toISOString(),
  }));

  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <AppShell
        user={{
          name: session.user.name,
          email: session.user.email,
          role: session.user.role as UserRole,
        }}
      >
        <KbClient articles={items} canEdit={canEdit} />
      </AppShell>
    </Suspense>
  );
}
