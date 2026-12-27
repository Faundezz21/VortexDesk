import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { evaluateSlaStatus } from "./sla";
import {
  TICKET_PRIORITY_LABELS,
  TICKET_STATUS_LABELS,
  type TicketPriority,
  type TicketStatus,
  type UserRole,
} from "./types";

export interface TicketFilterInput {
  userId: string;
  role: UserRole;
  q?: string;
  status?: string;
  priority?: string;
  unassigned?: boolean;
}

export function buildTicketWhere(
  input: TicketFilterInput
): Prisma.TicketWhereInput {
  const isStaff = input.role === "AGENTE" || input.role === "ADMIN";
  const where: Prisma.TicketWhereInput = {};

  if (!isStaff) {
    where.authorId = input.userId;
  }

  if (input.unassigned && isStaff) {
    where.assigneeId = null;
  }

  if (input.status === "ACTIVE") {
    where.status = { notIn: ["RESUELTO", "CERRADO"] };
  } else if (input.status === "DONE") {
    where.status = { in: ["RESUELTO", "CERRADO"] };
  } else if (
    input.status &&
    input.status !== "ALL" &&
    ["ABIERTO", "EN_PROGRESO", "ESPERANDO_CLIENTE", "RESUELTO", "CERRADO"].includes(
      input.status
    )
  ) {
    where.status = input.status as TicketStatus;
  }

  if (
    input.priority &&
    input.priority !== "ALL" &&
    ["BAJA", "MEDIA", "ALTA", "CRITICA"].includes(input.priority)
  ) {
    where.priority = input.priority as TicketPriority;
  }

  const q = input.q?.trim();
  if (q) {
    const numeric = Number(q.replace("#", ""));
    const orFilters: Prisma.TicketWhereInput[] = [
      { title: { contains: q, mode: "insensitive" } },
      { category: { contains: q, mode: "insensitive" } },
      { author: { name: { contains: q, mode: "insensitive" } } },
    ];
    if (Number.isInteger(numeric) && numeric > 0) {
      orFilters.push({ number: numeric });
    }
    where.OR = orFilters;
  }

  return where;
}

export function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatTicketsCsv(
  rows: Array<{
    number: number;
    title: string;
    status: TicketStatus;
    priority: TicketPriority;
    category: string;
    authorName: string;
    assigneeName: string | null;
    slaLabel: string;
    createdAt: Date;
  }>
): string {
  const header = [
    "Numero",
    "Asunto",
    "Estado",
    "Prioridad",
    "Categoria",
    "Autor",
    "Asignado",
    "SLA",
    "Creado",
  ].join(",");

  const lines = rows.map((r) =>
    [
      `#${r.number}`,
      r.title,
      TICKET_STATUS_LABELS[r.status],
      TICKET_PRIORITY_LABELS[r.priority],
      r.category,
      r.authorName,
      r.assigneeName ?? "Sin asignar",
      r.slaLabel,
      r.createdAt.toISOString(),
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  return [header, ...lines].join("\r\n");
}

export interface SidebarCounts {
  pendingCount: number;
  unassignedCount: number;
  slaRiskCount: number;
}

export async function getSidebarCounts(
  userId: string,
  role: UserRole
): Promise<SidebarCounts> {
  const isStaff = role === "AGENTE" || role === "ADMIN";
  const activeTickets = await prisma.ticket.findMany({
    where: {
      status: { notIn: ["RESUELTO", "CERRADO"] },
      ...(isStaff ? {} : { authorId: userId }),
    },
    select: {
      priority: true,
      status: true,
      createdAt: true,
      slaDueAt: true,
      assigneeId: true,
    },
  });

  let unassignedCount = 0;
  let slaRiskCount = 0;

  for (const t of activeTickets) {
    if (t.assigneeId === null) unassignedCount += 1;
    const sla = evaluateSlaStatus({
      createdAt: t.createdAt,
      priority: t.priority as TicketPriority,
      status: t.status as TicketStatus,
      dueAt: t.slaDueAt,
    });
    if (sla.health === "POR_VENCER" || sla.health === "VENCIDO") {
      slaRiskCount += 1;
    }
  }

  return {
    pendingCount: activeTickets.length,
    unassignedCount,
    slaRiskCount,
  };
}
