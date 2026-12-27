import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Inbox,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSidebarCounts } from "@/lib/ticket-queries";
import { evaluateSlaStatus } from "@/lib/sla";
import {
  TICKET_PRIORITY_LABELS,
  TICKET_STATUS_LABELS,
  type TicketPriority,
  type TicketStatus,
  type UserRole,
} from "@/lib/types";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const isStaff =
    session.user.role === "AGENTE" || session.user.role === "ADMIN";

  const [tickets, recentEvents, agents, sidebarCounts] = await Promise.all([
    prisma.ticket.findMany({
      where: isStaff ? undefined : { authorId: session.user.id },
      select: {
        id: true,
        status: true,
        priority: true,
        createdAt: true,
        slaDueAt: true,
        resolvedAt: true,
        assigneeId: true,
      },
    }),
    prisma.auditEvent.findMany({
      where: isStaff
        ? undefined
        : { ticket: { authorId: session.user.id } },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        ticket: { select: { id: true, number: true, title: true } },
      },
    }),
    isStaff
      ? prisma.user.findMany({
          where: { role: { in: ["AGENTE", "ADMIN"] } },
          select: { id: true, name: true, role: true },
        })
      : Promise.resolve([]),
    getSidebarCounts(session.user.id, session.user.role as UserRole),
  ]);

  const total = tickets.length;
  const openTickets = tickets.filter(
    (t) => t.status !== "RESUELTO" && t.status !== "CERRADO"
  ).length;
  const solvedTickets = total - openTickets;

  let slaOk = 0;
  let slaBreached = 0;
  for (const t of tickets) {
    const ev = evaluateSlaStatus({
      createdAt: t.createdAt,
      priority: t.priority as TicketPriority,
      status: t.status as TicketStatus,
      dueAt: t.slaDueAt,
      resolvedAt: t.resolvedAt,
    });
    if (ev.isBreached) slaBreached += 1;
    else slaOk += 1;
  }

  const slaCompliance = total > 0 ? Math.round((slaOk / total) * 100) : 100;

  const priorities: TicketPriority[] = ["CRITICA", "ALTA", "MEDIA", "BAJA"];
  const statuses: TicketStatus[] = [
    "ABIERTO",
    "EN_PROGRESO",
    "ESPERANDO_CLIENTE",
    "RESUELTO",
    "CERRADO",
  ];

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
              Dashboard y Analíticas
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Resumen operativo en tiempo real de tickets, cumplimiento SLA y
              actividad.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="flex items-center justify-between pt-5">
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    Total tickets
                  </div>
                  <div className="mt-1 text-2xl font-bold text-slate-900">
                    {total}
                  </div>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <Inbox className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-center justify-between pt-5">
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    En curso / Abiertos
                  </div>
                  <div className="mt-1 text-2xl font-bold text-sky-600">
                    {openTickets}
                  </div>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                  <Clock className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-center justify-between pt-5">
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    Cumplimiento SLA
                  </div>
                  <div className="mt-1 text-2xl font-bold text-emerald-600">
                    {slaCompliance}%
                  </div>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-center justify-between pt-5">
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    SLA vencidos
                  </div>
                  <div className="mt-1 text-2xl font-bold text-red-600">
                    {slaBreached}
                  </div>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-600">
                  <AlertTriangle className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Distribución por prioridad</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {priorities.map((p) => {
                  const count = tickets.filter((t) => t.priority === p).length;
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  const color =
                    p === "CRITICA"
                      ? "bg-red-500"
                      : p === "ALTA"
                        ? "bg-amber-500"
                        : p === "MEDIA"
                          ? "bg-sky-500"
                          : "bg-slate-400";
                  return (
                    <div key={p} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700">
                          {TICKET_PRIORITY_LABELS[p]}
                        </span>
                        <span className="text-slate-500">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${color}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Distribución por estado</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {statuses.map((s) => {
                  const count = tickets.filter((t) => t.status === s).length;
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  return (
                    <div key={s} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700">
                          {TICKET_STATUS_LABELS[s]}
                        </span>
                        <span className="text-slate-500">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-slate-800"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {isStaff && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-slate-500" />
                    Carga por agente
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {agents.map((ag) => {
                    const assigned = tickets.filter(
                      (t) => t.assigneeId === ag.id
                    );
                    const active = assigned.filter(
                      (t) => t.status !== "RESUELTO" && t.status !== "CERRADO"
                    ).length;
                    return (
                      <div
                        key={ag.id}
                        className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-sm"
                      >
                        <div>
                          <div className="font-medium text-slate-900">
                            {ag.name}
                          </div>
                          <div className="text-xs text-slate-500">{ag.role}</div>
                        </div>
                        <div className="text-right text-xs">
                          <span className="font-semibold text-slate-900">
                            {active} activos
                          </span>
                          <span className="text-slate-400">
                            {" "}
                            / {assigned.length} totales
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  <div className="pt-1 text-xs text-slate-500">
                    Resueltos totales: <strong>{solvedTickets}</strong>
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className={isStaff ? "" : "lg:col-span-2"}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-slate-500" />
                  Actividad reciente
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {recentEvents.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Sin eventos recientes.
                  </p>
                ) : (
                  recentEvents.map((ev) => (
                    <Link
                      key={ev.id}
                      href={`/tickets/${ev.ticket.id}`}
                      className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 px-3 py-2 text-xs transition-colors hover:bg-slate-50"
                    >
                      <div>
                        <span className="font-mono font-semibold text-slate-400">
                          #{ev.ticket.number}
                        </span>{" "}
                        <span className="font-medium text-slate-800">
                          {ev.description}
                        </span>
                      </div>
                      <time className="shrink-0 text-[11px] text-slate-400">
                        {ev.createdAt.toLocaleDateString("es-ES", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </time>
                    </Link>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </AppShell>
    </Suspense>
  );
}
