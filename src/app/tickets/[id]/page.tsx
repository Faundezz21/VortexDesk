import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Paperclip } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { RealtimeListener } from "@/components/tickets/realtime-listener";
import {
  TicketPriorityBadge,
  TicketSlaBadge,
  TicketStatusBadge,
} from "@/components/tickets/status-badges";
import { TicketControls } from "@/components/tickets/ticket-controls";
import { TicketStepper } from "@/components/tickets/ticket-stepper";
import {
  TicketTimeline,
  type TimelineItem,
} from "@/components/tickets/ticket-timeline";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSidebarCounts } from "@/lib/ticket-queries";
import type { TicketPriority, TicketStatus, UserRole } from "@/lib/types";

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const { id } = await params;
  const isStaff =
    session.user.role === "AGENTE" || session.user.role === "ADMIN";

  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: {
      author: { select: { id: true, name: true, email: true } },
      assignee: { select: { id: true, name: true, email: true } },
      attachments: {
        where: { messageId: null },
        orderBy: { createdAt: "asc" },
      },
      messages: {
        where: isStaff ? undefined : { isInternal: false },
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: { name: true, role: true } },
          attachments: true,
        },
      },
      auditEvents: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!ticket) {
    notFound();
  }

  const isOwner = ticket.authorId === session.user.id;
  if (!isStaff && !isOwner) {
    redirect("/tickets");
  }

  const [staffMembers, sidebarCounts] = await Promise.all([
    isStaff
      ? prisma.user.findMany({
          where: { role: { in: ["AGENTE", "ADMIN"] } },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
    getSidebarCounts(session.user.id, session.user.role as UserRole),
  ]);

  const timelineItems: TimelineItem[] = [
    ...ticket.messages.map((m) => ({
      kind: "message" as const,
      id: m.id,
      content: m.content,
      isInternal: m.isInternal,
      createdAt: m.createdAt.toISOString(),
      authorName: m.author.name,
      authorRole: m.author.role as UserRole,
      attachments: m.attachments.map((a) => ({
        id: a.id,
        filename: a.filename,
        sizeBytes: a.sizeBytes,
      })),
    })),
    ...ticket.auditEvents.map((e) => ({
      kind: "audit" as const,
      id: e.id,
      description: e.description,
      createdAt: e.createdAt.toISOString(),
    })),
  ].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  const canReply = ticket.status !== "CERRADO" && (isStaff || isOwner);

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
        <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/tickets"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a tickets
          </Link>
          <RealtimeListener ticketId={ticket.id} />
        </div>

        <TicketStepper status={ticket.status as TicketStatus} />

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-400">
                    #{ticket.number}
                  </span>
                  <TicketStatusBadge status={ticket.status as TicketStatus} />
                  <TicketPriorityBadge
                    priority={ticket.priority as TicketPriority}
                  />
                  <span className="text-xs text-slate-500">
                    · {ticket.category}
                  </span>
                </div>
                <CardTitle className="mt-2 text-xl">{ticket.title}</CardTitle>
                <div className="text-xs text-slate-500">
                  Por{" "}
                  <span className="font-medium text-slate-700">
                    {ticket.author.name}
                  </span>{" "}
                  ·{" "}
                  {ticket.createdAt.toLocaleString("es-ES", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                  {ticket.description}
                </p>

                {ticket.attachments.length > 0 && (
                  <div className="border-t border-slate-100 pt-3">
                    <div className="mb-2 text-xs font-medium text-slate-500">
                      Adjuntos iniciales
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {ticket.attachments.map((att) => (
                        <a
                          key={att.id}
                          href={`/api/uploads/${att.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Paperclip className="h-3 w-3 text-slate-400" />
                          {att.filename}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <TicketTimeline
              ticketId={ticket.id}
              items={timelineItems}
              currentUserRole={session.user.role as UserRole}
              canReply={canReply}
            />
          </div>

          <div className="space-y-5 lg:sticky lg:top-20 lg:self-start">
            <TicketControls
              ticketId={ticket.id}
              status={ticket.status as TicketStatus}
              priority={ticket.priority as TicketPriority}
              assigneeId={ticket.assigneeId}
              closedAt={ticket.closedAt ? ticket.closedAt.toISOString() : null}
              actorId={session.user.id}
              actorRole={session.user.role as UserRole}
              isTicketOwner={isOwner}
              staffMembers={staffMembers}
            />

            <Card>
              <CardHeader className="pb-3">
                <CardTitle>SLA</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <TicketSlaBadge
                  createdAt={ticket.createdAt}
                  priority={ticket.priority as TicketPriority}
                  status={ticket.status as TicketStatus}
                  dueAt={ticket.slaDueAt}
                  resolvedAt={ticket.resolvedAt}
                  showBar
                />
                <div className="text-xs text-slate-500">
                  Vence:{" "}
                  <span className="font-medium text-slate-700">
                    {ticket.slaDueAt.toLocaleString("es-ES", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
        </div>
      </AppShell>
    </Suspense>
  );
}
