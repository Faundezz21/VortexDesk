import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Clock } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import {
  TicketPriorityBadge,
  TicketSlaBadge,
  TicketStatusBadge,
} from "@/components/tickets/status-badges";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { evaluateSlaStatus, SLA_HOURS_BY_PRIORITY } from "@/lib/sla";
import { REOPEN_WINDOW_DAYS } from "@/lib/state-machine";
import { getSidebarCounts } from "@/lib/ticket-queries";
import type { TicketPriority, TicketStatus, UserRole } from "@/lib/types";

export default async function SlaMonitorPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const isStaff =
    session.user.role === "AGENTE" || session.user.role === "ADMIN";

  const [activeTickets, sidebarCounts] = await Promise.all([
    prisma.ticket.findMany({
      where: {
        status: { notIn: ["RESUELTO", "CERRADO"] },
        ...(isStaff ? {} : { authorId: session.user.id }),
      },
      include: {
        author: { select: { name: true } },
        assignee: { select: { name: true } },
      },
    }),
    getSidebarCounts(session.user.id, session.user.role as UserRole),
  ]);

  const evaluated = activeTickets
    .map((t) => ({
      ticket: t,
      sla: evaluateSlaStatus({
        createdAt: t.createdAt,
        priority: t.priority as TicketPriority,
        status: t.status as TicketStatus,
        dueAt: t.slaDueAt,
      }),
    }))
    .sort((a, b) => a.sla.remainingMs - b.sla.remainingMs);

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
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Monitor de SLA
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Tickets activos ordenados por urgencia de vencimiento y reglas del
              motor SLA.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            {(
              [
                { key: "CRITICA", label: "Crítica", tone: "text-red-700 bg-red-50 border-red-200" },
                { key: "ALTA", label: "Alta", tone: "text-amber-800 bg-amber-50 border-amber-200" },
                { key: "MEDIA", label: "Media", tone: "text-sky-700 bg-sky-50 border-sky-200" },
                { key: "BAJA", label: "Baja", tone: "text-slate-700 bg-white border-slate-200" },
              ] as const
            ).map((item) => (
              <div
                key={item.key}
                className={`rounded-xl border px-4 py-3 ${item.tone}`}
              >
                <div className="text-xs font-semibold uppercase tracking-wider opacity-80">
                  Prioridad {item.label}
                </div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold">
                    {SLA_HOURS_BY_PRIORITY[item.key]}h
                  </span>
                  <span className="text-xs opacity-75">objetivo</span>
                </div>
              </div>
            ))}
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-500" />
                Cola de urgencia ({evaluated.length} activos)
              </CardTitle>
              <span className="text-xs text-slate-500">
                Ventana de reapertura: {REOPEN_WINDOW_DAYS} días
              </span>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {evaluated.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No hay tickets activos pendientes de SLA.
                </p>
              ) : (
                evaluated.map(({ ticket }) => (
                  <Link
                    key={ticket.id}
                    href={`/tickets/${ticket.id}`}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-400">
                          #{ticket.number}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {ticket.title}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {ticket.author.name} ·{" "}
                        {ticket.assignee?.name ?? "Sin asignar"}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <TicketStatusBadge
                        status={ticket.status as TicketStatus}
                      />
                      <TicketPriorityBadge
                        priority={ticket.priority as TicketPriority}
                      />
                      <TicketSlaBadge
                        createdAt={ticket.createdAt}
                        priority={ticket.priority as TicketPriority}
                        status={ticket.status as TicketStatus}
                        dueAt={ticket.slaDueAt}
                      />
                      <ArrowRight className="h-4 w-4 text-slate-400" />
                    </div>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </AppShell>
    </Suspense>
  );
}
