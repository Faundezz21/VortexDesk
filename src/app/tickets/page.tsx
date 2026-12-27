import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { NewTicketModal } from "@/components/tickets/new-ticket-modal";
import { RealtimeListener } from "@/components/tickets/realtime-listener";
import { TicketsTable, type TicketRow } from "@/components/tickets/tickets-table";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/session-guard";
import { buildTicketWhere, getSidebarCounts } from "@/lib/ticket-queries";
import type { TicketPriority, TicketStatus } from "@/lib/types";

const PAGE_SIZE = 10;

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireAuth();
  const params = await searchParams;

  const q = typeof params.q === "string" ? params.q : undefined;
  const status = typeof params.status === "string" ? params.status : "ACTIVE";
  const priority =
    typeof params.priority === "string" ? params.priority : "ALL";
  const unassigned = params.unassigned === "true";
  const rawPage = typeof params.page === "string" ? Number(params.page) : 1;
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const isStaff = user.role === "AGENTE" || user.role === "ADMIN";
  const baseScope = isStaff ? {} : { authorId: user.id };
  const where = buildTicketWhere({
    userId: user.id,
    role: user.role,
    q,
    status,
    priority,
    unassigned,
  });

  const [tickets, totalFiltered, activeTotal, doneTotal, allTotal, sidebarCounts] =
    await Promise.all([
      prisma.ticket.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: PAGE_SIZE,
        skip: (page - 1) * PAGE_SIZE,
        include: {
          author: { select: { name: true } },
          assignee: { select: { name: true } },
          _count: {
            select: {
              messages: isStaff ? true : { where: { isInternal: false } },
            },
          },
        },
      }),
      prisma.ticket.count({ where }),
      prisma.ticket.count({
        where: { ...baseScope, status: { notIn: ["RESUELTO", "CERRADO"] } },
      }),
      prisma.ticket.count({
        where: { ...baseScope, status: { in: ["RESUELTO", "CERRADO"] } },
      }),
      prisma.ticket.count({ where: baseScope }),
      getSidebarCounts(user.id, user.role),
    ]);

  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));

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

  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <AppShell user={user} counts={sidebarCounts}>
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
                {activeTotal}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
              <div className="text-xs font-medium text-slate-500">
                SLA en riesgo
              </div>
              <div className="mt-1 text-2xl font-bold text-amber-600">
                {sidebarCounts.slaRiskCount}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
              <div className="text-xs font-medium text-slate-500">
                Resueltos
              </div>
              <div className="mt-1 text-2xl font-bold text-emerald-600">
                {doneTotal}
              </div>
            </div>
          </div>

          <TicketsTable
            data={rows}
            counts={{ ACTIVE: activeTotal, DONE: doneTotal, ALL: allTotal }}
            page={page}
            totalPages={totalPages}
            totalFiltered={totalFiltered}
          />
        </div>
      </AppShell>
    </Suspense>
  );
}
