import { describe, expect, it } from "vitest";
import {
  REOPEN_WINDOW_DAYS,
  assertTransition,
  canTransition,
  getAllowedNextStatuses,
} from "./state-machine";

describe("Máquina de estados estricta (lib/state-machine.ts)", () => {
  const closedAt = new Date("2026-06-01T12:00:00.000Z");

  it("permite el flujo lineal controlado para Agente/Admin", () => {
    expect(
      canTransition({
        from: "ABIERTO",
        to: "EN_PROGRESO",
        actorRole: "AGENTE",
        isTicketOwner: false,
      }).allowed
    ).toBe(true);

    expect(
      canTransition({
        from: "EN_PROGRESO",
        to: "ESPERANDO_CLIENTE",
        actorRole: "AGENTE",
        isTicketOwner: false,
      }).allowed
    ).toBe(true);

    expect(
      canTransition({
        from: "ESPERANDO_CLIENTE",
        to: "RESUELTO",
        actorRole: "AGENTE",
        isTicketOwner: false,
      }).allowed
    ).toBe(true);

    expect(
      canTransition({
        from: "RESUELTO",
        to: "CERRADO",
        actorRole: "ADMIN",
        isTicketOwner: false,
      }).allowed
    ).toBe(true);
  });

  it("bloquea saltos ilegales en la máquina de estados", () => {
    expect(
      canTransition({
        from: "ABIERTO",
        to: "CERRADO",
        actorRole: "ADMIN",
        isTicketOwner: false,
      }).allowed
    ).toBe(false);

    expect(
      canTransition({
        from: "ABIERTO",
        to: "RESUELTO",
        actorRole: "AGENTE",
        isTicketOwner: false,
      }).allowed
    ).toBe(false);

    expect(() =>
      assertTransition({
        from: "ABIERTO",
        to: "CERRADO",
        actorRole: "ADMIN",
        isTicketOwner: false,
      })
    ).toThrow(/Transición inválida/);
  });

  it("impide que un cliente cierre un ticket ajeno o lo marque en progreso", () => {
    const closeOthers = canTransition({
      from: "RESUELTO",
      to: "CERRADO",
      actorRole: "CLIENTE",
      isTicketOwner: false,
    });
    expect(closeOthers.allowed).toBe(false);

    const startOwn = canTransition({
      from: "ABIERTO",
      to: "EN_PROGRESO",
      actorRole: "CLIENTE",
      isTicketOwner: true,
    });
    expect(startOwn.allowed).toBe(false);

    const closeOwn = canTransition({
      from: "RESUELTO",
      to: "CERRADO",
      actorRole: "CLIENTE",
      isTicketOwner: true,
    });
    expect(closeOwn.allowed).toBe(true);
  });

  it("permite reabrir un ticket cerrado solo dentro del plazo para clientes", () => {
    const withinWindow = new Date(
      closedAt.getTime() + (REOPEN_WINDOW_DAYS - 1) * 24 * 60 * 60 * 1000
    );
    const expiredWindow = new Date(
      closedAt.getTime() + (REOPEN_WINDOW_DAYS + 1) * 24 * 60 * 60 * 1000
    );

    expect(
      canTransition({
        from: "CERRADO",
        to: "ABIERTO",
        actorRole: "CLIENTE",
        isTicketOwner: true,
        closedAt,
        now: withinWindow,
      }).allowed
    ).toBe(true);

    expect(
      canTransition({
        from: "CERRADO",
        to: "ABIERTO",
        actorRole: "CLIENTE",
        isTicketOwner: true,
        closedAt,
        now: expiredWindow,
      }).allowed
    ).toBe(false);

    // Un ADMIN sí puede reabrir fuera de plazo
    expect(
      canTransition({
        from: "CERRADO",
        to: "ABIERTO",
        actorRole: "ADMIN",
        isTicketOwner: false,
        closedAt,
        now: expiredWindow,
      }).allowed
    ).toBe(true);
  });

  it("calcula los estados permitidos para la UI según rol", () => {
    expect(
      getAllowedNextStatuses({
        from: "ABIERTO",
        actorRole: "CLIENTE",
        isTicketOwner: true,
      })
    ).toEqual([]);

    expect(
      getAllowedNextStatuses({
        from: "RESUELTO",
        actorRole: "CLIENTE",
        isTicketOwner: true,
      })
    ).toEqual(["CERRADO", "EN_PROGRESO"]);
  });
});
