import { PrismaClient, TicketPriority, TicketStatus, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { calculateSlaDeadline } from "../src/lib/sla";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Vortex123!", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@vortexdesk.local" },
    update: {},
    create: {
      name: "Laura Méndez (Admin)",
      email: "admin@vortexdesk.local",
      passwordHash,
      role: UserRole.ADMIN,
    },
  });

  const agent = await prisma.user.upsert({
    where: { email: "agente@vortexdesk.local" },
    update: {},
    create: {
      name: "Carlos Ruiz (Agente)",
      email: "agente@vortexdesk.local",
      passwordHash,
      role: UserRole.AGENTE,
    },
  });

  const client = await prisma.user.upsert({
    where: { email: "cliente@vortexdesk.local" },
    update: {},
    create: {
      name: "Sofía Torres (Cliente)",
      email: "cliente@vortexdesk.local",
      passwordHash,
      role: UserRole.CLIENTE,
    },
  });

  const existingKb = await prisma.kbArticle.count();
  if (existingKb === 0) {
    await prisma.kbArticle.createMany({
      data: [
        {
          title: "Como configurar la VPN corporativa en Windows y macOS",
          category: "Accesos",
          content:
            "1. Descarga el cliente WireGuard oficial.\n2. Solicita tu archivo .conf abriendo un ticket en categoria Accesos.\n3. Importa el perfil y activa el tunel. Si ves error de handshake, verifica tu conexion local o puerto UDP 51820.",
        },
        {
          title: "Solucion al error 502 Bad Gateway en facturacion",
          category: "Infraestructura",
          content:
            "Si el modulo de facturacion devuelve 502 de forma intermitente:\n1. Espera 30 segundos y reintenta sin duplicar la emision.\n2. Verifica en el monitor SLA si existe un incidente critico abierto.\n3. Adjunta la captura del codigo de correlacion en un ticket nuevo.",
        },
        {
          title: "Exportar reportes mensuales mayores a 30 dias sin timeout",
          category: "Aplicacion",
          content:
            "Para rangos superiores a 30 dias se recomienda dividir la descarga en quincenas o seleccionar formato CSV comprimido desde el menu avanzado de reportes.",
        },
        {
          title: "Politica de SLA y ventanas de respuesta en VortexDesk",
          category: "Soporte General",
          content:
            "Nuestros tiempos maximos de resolucion segun prioridad son:\n- Critica: 2 horas\n- Alta: 8 horas\n- Media: 24 horas\n- Baja: 48 horas\n\nUn ticket cerrado puede reabrirse dentro de los 7 dias posteriores al cierre.",
        },
      ],
    });
  }

  const existingCount = await prisma.ticket.count();
  if (existingCount > 0) {
    console.log("La base de datos ya tiene tickets sembrados.");
    return;
  }

  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 60 * 60 * 1000);

  const t1Created = hoursAgo(1.7);
  await prisma.ticket.create({
    data: {
      title: "Caída intermitente del servidor de facturación",
      description:
        "Desde las 09:00 AM los usuarios reciben error 502 al generar comprobantes electrónicos.",
      status: TicketStatus.EN_PROGRESO,
      priority: TicketPriority.CRITICA,
      category: "Infraestructura",
      createdAt: t1Created,
      slaDueAt: calculateSlaDeadline(t1Created, "CRITICA"),
      authorId: client.id,
      assigneeId: agent.id,
      messages: {
        create: [
          {
            content:
              "Estamos revisando los logs del balanceador y la base de datos. Te actualizamos en breve.",
            isInternal: false,
            authorId: agent.id,
          },
          {
            content:
              "Nota interna: El pool de conexiones a Postgres llegó al límite. Revisar pg_stat_activity.",
            isInternal: true,
            authorId: agent.id,
          },
        ],
      },
      auditEvents: {
        create: [
          {
            actorId: client.id,
            action: "TICKET_CREATED",
            description: "Ticket creado con prioridad Alta",
          },
          {
            actorId: agent.id,
            action: "STATUS_CHANGED",
            field: "status",
            oldValue: "ABIERTO",
            newValue: "EN_PROGRESO",
            description: `${agent.name} cambió el estado de Abierto a En progreso`,
          },
          {
            actorId: agent.id,
            action: "PRIORITY_CHANGED",
            field: "priority",
            oldValue: "ALTA",
            newValue: "CRITICA",
            description: `${agent.name} cambió prioridad de Alta a Crítica`,
          },
        ],
      },
    },
  });

  const t2Created = hoursAgo(5);
  await prisma.ticket.create({
    data: {
      title: "Solicitud de acceso VPN para nuevo ingreso",
      description:
        "Necesito habilitar credenciales VPN para el analista de finanzas que ingresa el lunes.",
      status: TicketStatus.ESPERANDO_CLIENTE,
      priority: TicketPriority.MEDIA,
      category: "Accesos",
      createdAt: t2Created,
      slaDueAt: calculateSlaDeadline(t2Created, "MEDIA"),
      authorId: client.id,
      assigneeId: agent.id,
      messages: {
        create: [
          {
            content:
              "Por favor confírmanos el correo corporativo asignado y el número de legajo para emitir el certificado.",
            isInternal: false,
            authorId: agent.id,
          },
        ],
      },
      auditEvents: {
        create: [
          {
            actorId: client.id,
            action: "TICKET_CREATED",
            description: "Ticket creado con prioridad Media",
          },
          {
            actorId: agent.id,
            action: "STATUS_CHANGED",
            field: "status",
            oldValue: "EN_PROGRESO",
            newValue: "ESPERANDO_CLIENTE",
            description: `${agent.name} cambió el estado de En progreso a Esperando cliente`,
          },
        ],
      },
    },
  });

  const t3Created = hoursAgo(12);
  await prisma.ticket.create({
    data: {
      title: "Error al exportar reporte mensual a CSV",
      description:
        "El botón de descarga queda cargando indefinidamente cuando selecciono más de 30 días.",
      status: TicketStatus.ABIERTO,
      priority: TicketPriority.ALTA,
      category: "Aplicación",
      createdAt: t3Created,
      slaDueAt: calculateSlaDeadline(t3Created, "ALTA"),
      authorId: client.id,
      auditEvents: {
        create: [
          {
            actorId: client.id,
            action: "TICKET_CREATED",
            description: "Ticket creado con prioridad Alta",
          },
        ],
      },
    },
  });

  const t4Created = hoursAgo(20);
  const t4Resolved = hoursAgo(14);
  await prisma.ticket.create({
    data: {
      title: "Actualización de certificado SSL en portal interno",
      description: "El navegador muestra advertencia de certificado próximo a vencer.",
      status: TicketStatus.RESUELTO,
      priority: TicketPriority.BAJA,
      category: "Seguridad",
      createdAt: t4Created,
      slaDueAt: calculateSlaDeadline(t4Created, "BAJA"),
      resolvedAt: t4Resolved,
      authorId: client.id,
      assigneeId: admin.id,
      messages: {
        create: [
          {
            content: "Certificado renovado y validado correctamente en todos los nodos.",
            isInternal: false,
            authorId: admin.id,
          },
        ],
      },
      auditEvents: {
        create: [
          {
            actorId: admin.id,
            action: "STATUS_CHANGED",
            field: "status",
            oldValue: "EN_PROGRESO",
            newValue: "RESUELTO",
            description: `${admin.name} marcó el ticket como Resuelto`,
          },
        ],
      },
    },
  });

  console.log("Seed completado: admin, agente, cliente y 4 tickets creados.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
