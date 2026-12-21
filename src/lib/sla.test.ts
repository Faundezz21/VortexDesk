import { describe, expect, it } from "vitest";
import {
  SLA_HOURS_BY_PRIORITY,
  calculateSlaDeadline,
  evaluateSlaStatus,
  formatSlaRemaining,
} from "./sla";

describe("Motor de SLA (lib/sla.ts)", () => {
  const baseDate = new Date("2026-06-01T10:00:00.000Z");

  it("calcula correctamente la fecha límite según cada prioridad", () => {
    expect(calculateSlaDeadline(baseDate, "BAJA").toISOString()).toBe(
      "2026-06-03T10:00:00.000Z"
    );
    expect(calculateSlaDeadline(baseDate, "MEDIA").toISOString()).toBe(
      "2026-06-02T10:00:00.000Z"
    );
    expect(calculateSlaDeadline(baseDate, "ALTA").toISOString()).toBe(
      "2026-06-01T18:00:00.000Z"
    );
    expect(calculateSlaDeadline(baseDate, "CRITICA").toISOString()).toBe(
      "2026-06-01T12:00:00.000Z"
    );
    expect(SLA_HOURS_BY_PRIORITY).toEqual({
      BAJA: 48,
      MEDIA: 24,
      ALTA: 8,
      CRITICA: 2,
    });
  });

  it("marca EN_TIEMPO cuando queda más del 25% de la ventana", () => {
    // ventana critica de 2h -> 25% = 30m, a los 60m queda 50%
    const now = new Date("2026-06-01T11:00:00.000Z");
    const result = evaluateSlaStatus({
      createdAt: baseDate,
      priority: "CRITICA",
      status: "ABIERTO",
      now,
    });

    expect(result.health).toBe("EN_TIEMPO");
    expect(result.label).toBe("En tiempo");
    expect(result.isBreached).toBe(false);
    expect(result.percentRemaining).toBe(50);
  });

  it("marca POR_VENCER exactamente en el umbral del 25% y por debajo", () => {
    // ventana critica de 2h -> 25% = 30m restantes -> 11:30
    const atThreshold = new Date("2026-06-01T11:30:00.000Z");
    const resultAt = evaluateSlaStatus({
      createdAt: baseDate,
      priority: "CRITICA",
      status: "EN_PROGRESO",
      now: atThreshold,
    });

    expect(resultAt.health).toBe("POR_VENCER");
    expect(resultAt.label).toBe("Por vencer");
    expect(resultAt.percentRemaining).toBe(25);

    // 1 segundo antes de vencer sigue por vencer
    const oneSecLeft = new Date("2026-06-01T11:59:59.000Z");
    const resultNear = evaluateSlaStatus({
      createdAt: baseDate,
      priority: "CRITICA",
      status: "EN_PROGRESO",
      now: oneSecLeft,
    });
    expect(resultNear.health).toBe("POR_VENCER");
    expect(resultNear.isBreached).toBe(false);
  });

  it("marca VENCIDO cuando el tiempo restante es negativo", () => {
    const expired = new Date("2026-06-01T12:00:01.000Z");
    const result = evaluateSlaStatus({
      createdAt: baseDate,
      priority: "CRITICA",
      status: "ABIERTO",
      now: expired,
    });

    expect(result.health).toBe("VENCIDO");
    expect(result.label).toBe("Vencido");
    expect(result.isBreached).toBe(true);
    expect(result.percentRemaining).toBe(0);
  });

  it("evalúa tickets RESUELTOS o CERRADOS contra resolvedAt (CUMPLIDO vs VENCIDO)", () => {
    const resolvedOnTime = new Date("2026-06-01T17:00:00.000Z"); // prioridad alta 8h -> 18:00
    const laterNow = new Date("2026-06-05T10:00:00.000Z");

    const fulfilled = evaluateSlaStatus({
      createdAt: baseDate,
      priority: "ALTA",
      status: "RESUELTO",
      resolvedAt: resolvedOnTime,
      now: laterNow,
    });

    expect(fulfilled.health).toBe("CUMPLIDO");
    expect(fulfilled.isBreached).toBe(false);

    const resolvedLate = new Date("2026-06-01T19:00:00.000Z");
    const breached = evaluateSlaStatus({
      createdAt: baseDate,
      priority: "ALTA",
      status: "CERRADO",
      resolvedAt: resolvedLate,
      now: laterNow,
    });

    expect(breached.health).toBe("VENCIDO");
    expect(breached.isBreached).toBe(true);
  });

  it("formatea correctamente tiempos restantes y excedidos", () => {
    expect(formatSlaRemaining(90 * 60 * 1000)).toBe("Restan 1h 30m");
    expect(formatSlaRemaining(45 * 60 * 1000)).toBe("Restan 45m");
    expect(formatSlaRemaining(-125 * 60 * 1000)).toBe("Excedido por 2h 5m");
  });
});
