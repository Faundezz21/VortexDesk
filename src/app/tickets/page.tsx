import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { NewTicketModal } from "@/components/tickets/new-ticket-modal";
import { RealtimeListener } from "@/components/tickets/realtime-listener";
import { TicketsTable, type TicketRow } from "@/components/tickets/tickets-table";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { evaluateSlaStatus } from "@/lib/sla";
import type { TicketPriority, TicketStatus, UserRole } from "@/lib/types";

export default async function TicketsPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const isStaff =
    session.user.role === "AGENTE" || session.user.role === "ADMIN";

  const tickets = await prisma.ticket.findMany({
    where: isStaff ? undefined : { authorId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      author: { select: { name: true } },
      assignee: { select: { name: true } },
      _count: {
        select: {
          messages: isStaff ? true : { where: { isInternal: false } },
        },
      },
    },
  });

  const rows: TicketRow[] = tickets.map((t) => ({
    id: t.id,
    number: t.number,
    title: t.title,
    status: t.status as TicketStatus,
    priority: t.priority as TicketPriority,
    category: t.category,
    createdAt: t.createdAt.toISOString(),
    slaDueAt: t.slaDueAt.toISOString(),
    resolvedAt: t.resolvedAt ? t.resolvedAt.toISOString() : null,
    authorName: t.author.name,
    assigneeName: t.assignee?.name ?? null,
    messagesCount: t._count.messages,
  }));

  const activeCount = tickets.filter(
    (t) => t.status !== "RESUELTO" && t.status !== "CERRADO"
  ).length;

  const atRiskCount = tickets.filter((t) => {
    const sla = evaluateSlaStatus({
      createdAt: t.createdAt,
      priority: t.priority as TicketPriority,
      status: t.status as TicketStatus,
      dueAt: t.slaDueAt,
      resolvedAt: t.resolvedAt,
    });
    return sla.health === "POR_VENCER" || sla.health === "VENCIDO";
  }).length;

  const resolvedCount = tickets.filter(
    (t) => t.status === "RESUELTO" || t.status === "CERRADO"
  ).length;

  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <AppShell
        user={{
          name: session.user.name,
          email: session.user.email,
          role: session.user.role as UserRole,
        }}
      >
        <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {isStaff ? "Tickets de soporte" : "Mis tickets"}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Haz clic en cualquier fila para abrir la conversación y gestionar
              su estado.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <RealtimeListener />
            <NewTicketModal />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <div className="text-xs font-medium text-slate-500">Activos</div>
            <div className="mt-1 text-2xl font-bold text-slate-900">
              {activeCount}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <div className="text-xs font-medium text-slate-500">
              SLA en riesgo
            </div>
            <div className="mt-1 text-2xl font-bold text-amber-600">
              {atRiskCount}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <div className="text-xs font-medium text-slate-500">Resueltos</div>
            <div className="mt-1 text-2xl font-bold text-emerald-600">
              {resolvedCount}
            </div>
          </div>
        </div>

        <TicketsTable data={rows} />
        </div>
      </AppShell>
    </Suspense>
  );
}
