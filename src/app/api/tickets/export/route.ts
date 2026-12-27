import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { evaluateSlaStatus } from "@/lib/sla";
import { buildTicketWhere, formatTicketsCsv } from "@/lib/ticket-queries";
import type { TicketPriority, TicketStatus, UserRole } from "@/lib/types";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const where = buildTicketWhere({
    userId: session.user.id,
    role: session.user.role as UserRole,
    q: searchParams.get("q") ?? undefined,
    status: searchParams.get("status") ?? "ACTIVE",
    priority: searchParams.get("priority") ?? "ALL",
    unassigned: searchParams.get("unassigned") === "true",
  });

  const tickets = await prisma.ticket.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      author: { select: { name: true } },
      assignee: { select: { name: true } },
    },
  });

  const csv = formatTicketsCsv(
    tickets.map((t) => {
      const sla = evaluateSlaStatus({
        createdAt: t.createdAt,
        priority: t.priority as TicketPriority,
        status: t.status as TicketStatus,
        dueAt: t.slaDueAt,
        resolvedAt: t.resolvedAt,
      });
      return {
        number: t.number,
        title: t.title,
        status: t.status as TicketStatus,
        priority: t.priority as TicketPriority,
        category: t.category,
        authorName: t.author.name,
        assigneeName: t.assignee?.name ?? null,
        slaLabel: sla.label,
        createdAt: t.createdAt,
      };
    })
  );

  return new NextResponse(`\uFEFF${csv}`, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vortexdesk-tickets.csv"`,
    },
  });
}
