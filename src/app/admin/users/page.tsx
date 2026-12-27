import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  UsersClient,
  type AdminUserRow,
} from "@/components/admin/users-client";
import { AppShell } from "@/components/layout/app-shell";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSidebarCounts } from "@/lib/ticket-queries";
import type { UserRole } from "@/lib/types";

export default async function AdminUsersPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  if (session.user.role !== "ADMIN") {
    redirect("/tickets");
  }

  const [users, sidebarCounts] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        _count: {
          select: {
            createdTickets: true,
            assignedTickets: true,
          },
        },
      },
    }),
    getSidebarCounts(session.user.id, session.user.role as UserRole),
  ]);

  const rows: AdminUserRow[] = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role as UserRole,
    createdTickets: u._count.createdTickets,
    assignedTickets: u._count.assignedTickets,
    createdAt: u.createdAt.toISOString(),
  }));

  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <AppShell
        user={{
          name: session.user.name,
          email: session.user.email,
          role: session.user.role as UserRole,
        }}
        counts={sidebarCounts}
      >
        <UsersClient users={rows} currentUserId={session.user.id} />
      </AppShell>
    </Suspense>
  );
}
