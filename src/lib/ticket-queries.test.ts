import { describe, expect, it } from "vitest";
import {
  buildTicketWhere,
  escapeCsvCell,
  formatTicketsCsv,
} from "./ticket-queries";

describe("filtros por rol y exportacion csv (lib/ticket-queries.ts)", () => {
  it("restringe la consulta al autor cuando el rol es cliente", () => {
    const where = buildTicketWhere({
      userId: "user-1",
      role: "CLIENTE",
      status: "ACTIVE",
      unassigned: true,
    });

    expect(where.authorId).toBe("user-1");
    expect(where.assigneeId).toBeUndefined();
    expect(where.status).toEqual({ notIn: ["RESUELTO", "CERRADO"] });
  });

  it("permite filtrar sin asignar a agentes y admins", () => {
    const where = buildTicketWhere({
      userId: "agent-1",
      role: "AGENTE",
      status: "ALL",
      priority: "CRITICA",
      unassigned: true,
      q: "#12",
    });

    expect(where.authorId).toBeUndefined();
    expect(where.assigneeId).toBeNull();
    expect(where.priority).toBe("CRITICA");
    expect(where.OR).toEqual(
      expect.arrayContaining([expect.objectContaining({ number: 12 })])
    );
  });

  it("escapa correctamente comas y comillas en csv", () => {
    expect(escapeCsvCell('Error, "502"')).toBe('"Error, ""502"""');

    const csv = formatTicketsCsv([
      {
        number: 7,
        title: "Falla en login",
        status: "ABIERTO",
        priority: "ALTA",
        category: "Accesos",
        authorName: "Ana",
        assigneeName: null,
        slaLabel: "En tiempo",
        createdAt: new Date("2026-12-20T10:00:00.000Z"),
      },
    ]);

    expect(csv).toContain("#7,Falla en login,Abierto,Alta,Accesos,Ana,Sin asignar,En tiempo");
  });
});
