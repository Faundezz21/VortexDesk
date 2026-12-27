"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { sendTicketNotification } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";
import { calculateSlaDeadline } from "@/lib/sla";
import { publishTicketEvent } from "@/lib/sse";
import { assertTransition } from "@/lib/state-machine";
import {
  TICKET_PRIORITY_LABELS,
  TICKET_STATUS_LABELS,
  type TicketPriority,
  type TicketStatus,
  type UserRole,
} from "@/lib/types";
import { deleteStoredFiles, saveUploadedFiles } from "@/lib/uploads";

const createTicketSchema = z.object({
  title: z.string().min(4, "El título debe tener al menos 4 caracteres").max(160),
  description: z.string().min(10, "Describe el problema con al menos 10 caracteres"),
  priority: z.enum(["BAJA", "MEDIA", "ALTA", "CRITICA"]),
  category: z.string().min(2).max(60).default("Soporte General"),
});

async function requireSession() {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Debes iniciar sesión para realizar esta acción.");
  }
  return session.user;
}

export async function createTicketAction(formData: FormData) {
  const user = await requireSession();

  const parsed = createTicketSchema.safeParse({
    title: String(formData.get("title") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    priority: String(formData.get("priority") ?? "MEDIA"),
    category: String(formData.get("category") ?? "Soporte General").trim(),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Datos del ticket inválidos.",
    };
  }

  const files = formData
    .getAll("files")
    .filter((item): item is File => item instanceof File && item.size > 0);
  const savedFiles = await saveUploadedFiles(files);

  const now = new Date();
  const priority = parsed.data.priority as TicketPriority;
  const slaDueAt = calculateSlaDeadline(now, priority);

  const ticket = await prisma.ticket.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      priority,
      category: parsed.data.category,
      status: "ABIERTO",
      createdAt: now,
      slaDueAt,
      authorId: user.id,
      attachments: {
        create: savedFiles.map((f) => ({
          filename: f.filename,
          storedName: f.storedName,
          mimeType: f.mimeType,
          sizeBytes: f.sizeBytes,
          uploadedById: user.id,
        })),
      },
      auditEvents: {
        create: {
          actorId: user.id,
          action: "TICKET_CREATED",
          description: `${user.name ?? "Usuario"} creó el ticket con prioridad ${TICKET_PRIORITY_LABELS[priority]}`,
        },
      },
    },
  });

  // Notificar al autor y a los agentes/admins en Mailpit
  const staff = await prisma.user.findMany({
    where: { role: { in: ["AGENTE", "ADMIN"] } },
    select: { email: true },
  });

  const recipients = Array.from(
    new Set([user.email, ...staff.map((s) => s.email)].filter(Boolean) as string[])
  );

  await Promise.all(
    recipients.map((to) =>
      sendTicketNotification({
        to,
        subject: `[VortexDesk #${ticket.number}] Nuevo ticket: ${ticket.title}`,
        ticketNumber: ticket.number,
        ticketTitle: ticket.title,
        ticketId: ticket.id,
        heading: "Nuevo ticket registrado",
        bodyText: `${user.name ?? "Cliente"} creó un ticket (${TICKET_PRIORITY_LABELS[priority]}):\n\n${ticket.description}`,
      })
    )
  );

  publishTicketEvent({ type: "ticket:created", ticketId: ticket.id });
  revalidatePath("/tickets");
  redirect(`/tickets/${ticket.id}`);
}

export async function addTicketMessageAction(formData: FormData) {
  const user = await requireSession();
  const ticketId = String(formData.get("ticketId") ?? "");
  const content = String(formData.get("content") ?? "").trim();
  const requestedInternal = formData.get("isInternal") === "true";

  if (!ticketId || content.length < 1) {
    return { error: "El mensaje no puede estar vacío." };
  }

  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: {
      author: { select: { id: true, email: true, name: true } },
      assignee: { select: { id: true, email: true, name: true } },
    },
  });

  if (!ticket) {
    return { error: "Ticket no encontrado." };
  }

  const isStaff = user.role === "AGENTE" || user.role === "ADMIN";
  const isOwner = ticket.authorId === user.id;

  if (!isStaff && !isOwner) {
    return { error: "No tienes permisos para responder en este ticket." };
  }

  // Solo Agentes y Admins pueden crear notas internas
  const isInternal = isStaff ? requestedInternal : false;

  const files = formData
    .getAll("files")
    .filter((item): item is File => item instanceof File && item.size > 0);
  const savedFiles = await saveUploadedFiles(files);

  const shouldAutoResume =
    !isInternal &&
    user.role === "CLIENTE" &&
    ticket.status === "ESPERANDO_CLIENTE";

  await prisma.$transaction(async (tx) => {
    const message = await tx.ticketMessage.create({
      data: {
        ticketId: ticket.id,
        authorId: user.id,
        content,
        isInternal,
      },
    });

    if (savedFiles.length > 0) {
      await tx.attachment.createMany({
        data: savedFiles.map((f) => ({
          ticketId: ticket.id,
          messageId: message.id,
          filename: f.filename,
          storedName: f.storedName,
          mimeType: f.mimeType,
          sizeBytes: f.sizeBytes,
          uploadedById: user.id,
        })),
      });
    }

    if (shouldAutoResume) {
      await tx.ticket.update({
        where: { id: ticket.id },
        data: { status: "EN_PROGRESO" },
      });

      await tx.auditEvent.create({
        data: {
          ticketId: ticket.id,
          actorId: user.id,
          action: "STATUS_CHANGED",
          field: "status",
          oldValue: "ESPERANDO_CLIENTE",
          newValue: "EN_PROGRESO",
          description: `${user.name ?? "Cliente"} respondió y el ticket volvió a En progreso`,
        },
      });
    }
  });

  if (!isInternal) {
    const targetEmail = isOwner
      ? ticket.assignee?.email
      : ticket.author.email;

    if (targetEmail) {
      await sendTicketNotification({
        to: targetEmail,
        subject: `[VortexDesk #${ticket.number}] Nueva respuesta en: ${ticket.title}`,
        ticketNumber: ticket.number,
        ticketTitle: ticket.title,
        ticketId: ticket.id,
        heading: `Nueva respuesta de ${user.name ?? "Soporte"}`,
        bodyText: content,
      });
    }
  }

  publishTicketEvent({ type: "message:created", ticketId: ticket.id });
  revalidatePath(`/tickets/${ticket.id}`);
  revalidatePath("/tickets");
  return { error: null };
}

export async function changeTicketStatusAction(
  ticketId: string,
  nextStatus: TicketStatus
) {
  const user = await requireSession();
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: { author: { select: { email: true } } },
  });

  if (!ticket) {
    return { error: "Ticket no encontrado." };
  }

  const now = new Date();
  const isOwner = ticket.authorId === user.id;

  try {
    assertTransition({
      from: ticket.status as TicketStatus,
      to: nextStatus,
      actorRole: user.role as UserRole,
      isTicketOwner: isOwner,
      closedAt: ticket.closedAt,
      now,
    });
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Transición no permitida.",
    };
  }

  const updateData: {
    status: TicketStatus;
    resolvedAt?: Date | null;
    closedAt?: Date | null;
  } = {
    status: nextStatus,
  };

  if (nextStatus === "RESUELTO") {
    updateData.resolvedAt = now;
  } else if (nextStatus === "CERRADO") {
    updateData.closedAt = now;
    if (!ticket.resolvedAt) {
      updateData.resolvedAt = now;
    }
  } else if (nextStatus === "ABIERTO" || nextStatus === "EN_PROGRESO") {
    updateData.resolvedAt = null;
    updateData.closedAt = null;
  }

  await prisma.$transaction([
    prisma.ticket.update({
      where: { id: ticket.id },
      data: updateData,
    }),
    prisma.auditEvent.create({
      data: {
        ticketId: ticket.id,
        actorId: user.id,
        action: "STATUS_CHANGED",
        field: "status",
        oldValue: ticket.status,
        newValue: nextStatus,
        description: `${user.name ?? "Usuario"} cambió el estado de ${TICKET_STATUS_LABELS[ticket.status as TicketStatus]} a ${TICKET_STATUS_LABELS[nextStatus]}`,
      },
    }),
  ]);

  if (ticket.author.email) {
    await sendTicketNotification({
      to: ticket.author.email,
      subject: `[VortexDesk #${ticket.number}] Estado actualizado: ${TICKET_STATUS_LABELS[nextStatus]}`,
      ticketNumber: ticket.number,
      ticketTitle: ticket.title,
      ticketId: ticket.id,
      heading: "Actualización de estado",
      bodyText: `El estado del ticket pasó de ${TICKET_STATUS_LABELS[ticket.status as TicketStatus]} a ${TICKET_STATUS_LABELS[nextStatus]}.`,
    });
  }

  publishTicketEvent({ type: "ticket:updated", ticketId: ticket.id });
  revalidatePath(`/tickets/${ticket.id}`);
  revalidatePath("/tickets");
  return { error: null };
}

export async function changeTicketPriorityAction(
  ticketId: string,
  nextPriority: TicketPriority
) {
  const user = await requireSession();
  if (user.role !== "AGENTE" && user.role !== "ADMIN") {
    return { error: "Solo agentes o administradores pueden cambiar la prioridad." };
  }

  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) {
    return { error: "Ticket no encontrado." };
  }

  if (ticket.priority === nextPriority) {
    return { error: null };
  }

  const newSlaDueAt = calculateSlaDeadline(ticket.createdAt, nextPriority);

  await prisma.$transaction([
    prisma.ticket.update({
      where: { id: ticket.id },
      data: {
        priority: nextPriority,
        slaDueAt: newSlaDueAt,
      },
    }),
    prisma.auditEvent.create({
      data: {
        ticketId: ticket.id,
        actorId: user.id,
        action: "PRIORITY_CHANGED",
        field: "priority",
        oldValue: ticket.priority,
        newValue: nextPriority,
        description: `${user.name ?? "Agente"} cambió prioridad de ${TICKET_PRIORITY_LABELS[ticket.priority as TicketPriority]} a ${TICKET_PRIORITY_LABELS[nextPriority]}`,
      },
    }),
  ]);

  publishTicketEvent({ type: "ticket:updated", ticketId: ticket.id });
  revalidatePath(`/tickets/${ticket.id}`);
  revalidatePath("/tickets");
  return { error: null };
}

export async function assignTicketAction(
  ticketId: string,
  assigneeId: string | null
) {
  const user = await requireSession();
  if (user.role !== "AGENTE" && user.role !== "ADMIN") {
    return { error: "Solo agentes o administradores pueden reasignar tickets." };
  }

  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) {
    return { error: "Ticket no encontrado." };
  }

  const targetUser = assigneeId
    ? await prisma.user.findUnique({
        where: { id: assigneeId },
        select: { id: true, name: true },
      })
    : null;

  await prisma.$transaction([
    prisma.ticket.update({
      where: { id: ticket.id },
      data: { assigneeId: targetUser?.id ?? null },
    }),
    prisma.auditEvent.create({
      data: {
        ticketId: ticket.id,
        actorId: user.id,
        action: "ASSIGNEE_CHANGED",
        field: "assigneeId",
        oldValue: ticket.assigneeId ?? "Sin asignar",
        newValue: targetUser?.id ?? "Sin asignar",
        description: targetUser
          ? `${user.name ?? "Agente"} asignó el ticket a ${targetUser.name}`
          : `${user.name ?? "Agente"} quitó la asignación del ticket`,
      },
    }),
  ]);

  publishTicketEvent({ type: "ticket:updated", ticketId: ticket.id });
  revalidatePath(`/tickets/${ticket.id}`);
  revalidatePath("/tickets");
  return { error: null };
}

export async function deleteTicketAction(ticketId: string) {
  const user = await requireSession();
  if (user.role !== "ADMIN") {
    return { error: "Solo un administrador puede eliminar tickets." };
  }

  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: {
      attachments: { select: { storedName: true } },
    },
  });

  if (!ticket) {
    return { error: "Ticket no encontrado." };
  }

  const storedNames = ticket.attachments.map((a) => a.storedName);
  await prisma.ticket.delete({ where: { id: ticket.id } });
  await deleteStoredFiles(storedNames);

  publishTicketEvent({ type: "ticket:updated", ticketId: ticket.id });
  revalidatePath("/tickets");
  redirect("/tickets");
}
