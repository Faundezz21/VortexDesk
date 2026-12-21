import type { TicketStatus, UserRole } from "./types";

// plazo maximo en dias tras el cierre para que un cliente reabra un ticket
export const REOPEN_WINDOW_DAYS = 7;

export interface TransitionContext {
  from: TicketStatus;
  to: TicketStatus;
  actorRole: UserRole;
  isTicketOwner: boolean;
  closedAt?: Date | null;
  now?: Date;
}

export interface TransitionResult {
  allowed: boolean;
  reason?: string;
}

const VALID_TRANSITIONS: Record<TicketStatus, readonly TicketStatus[]> = {
  ABIERTO: ["EN_PROGRESO"],
  EN_PROGRESO: ["ESPERANDO_CLIENTE", "RESUELTO"],
  ESPERANDO_CLIENTE: ["EN_PROGRESO", "RESUELTO"],
  RESUELTO: ["CERRADO", "EN_PROGRESO"],
  CERRADO: ["ABIERTO"],
};

// evalua si una transicion es valida segun la maquina de estados y el rol
export function canTransition(ctx: TransitionContext): TransitionResult {
  const { from, to, actorRole, isTicketOwner, closedAt, now = new Date() } = ctx;

  if (from === to) {
    return {
      allowed: false,
      reason: `El ticket ya se encuentra en estado ${from}.`,
    };
  }

  const allowedTargets = VALID_TRANSITIONS[from];
  if (!allowedTargets.includes(to)) {
    return {
      allowed: false,
      reason: `Transición inválida de ${from} a ${to}.`,
    };
  }

  // reglas de negocio por rol
  if (actorRole === "CLIENTE") {
    if (!isTicketOwner) {
      return {
        allowed: false,
        reason: "Un cliente no puede modificar el estado de un ticket ajeno.",
      };
    }

    // un cliente nunca puede pasar a en_progreso, esperando_cliente ni resuelto
    if (from === "ABIERTO" && to === "EN_PROGRESO") {
      return {
        allowed: false,
        reason: "Un cliente no puede marcar un ticket como En progreso.",
      };
    }

    if (to === "ESPERANDO_CLIENTE" || to === "RESUELTO") {
      return {
        allowed: false,
        reason: `Un cliente no puede cambiar un ticket a estado ${to}.`,
      };
    }

    // reapertura de ticket cerrado permitida solo dentro de reopen_window_days
    if (from === "CERRADO" && to === "ABIERTO") {
      if (!closedAt) {
        return {
          allowed: false,
          reason: "No se encontró la fecha de cierre para validar la reapertura.",
        };
      }
      const elapsedMs = now.getTime() - closedAt.getTime();
      const maxWindowMs = REOPEN_WINDOW_DAYS * 24 * 60 * 60 * 1000;
      if (elapsedMs > maxWindowMs) {
        return {
          allowed: false,
          reason: `El plazo de ${REOPEN_WINDOW_DAYS} días para reabrir este ticket ha expirado.`,
        };
      }
    }

    return { allowed: true };
  }

  // solo admin puede reabrir tickets cerrados fuera de plazo
  if (from === "CERRADO" && to === "ABIERTO" && actorRole === "AGENTE" && closedAt) {
    const elapsedMs = now.getTime() - closedAt.getTime();
    const maxWindowMs = REOPEN_WINDOW_DAYS * 24 * 60 * 60 * 1000;
    if (elapsedMs > maxWindowMs) {
      return {
        allowed: false,
        reason: `Solo un administrador puede reabrir un ticket cerrado hace más de ${REOPEN_WINDOW_DAYS} días.`,
      };
    }
  }

  return { allowed: true };
}

// lanza error descriptivo si la transicion no esta permitida
export function assertTransition(ctx: TransitionContext): void {
  const result = canTransition(ctx);
  if (!result.allowed) {
    throw new Error(result.reason ?? "Transición de estado no permitida.");
  }
}

// devuelve los estados destino permitidos para la ui segun rol y contexto
export function getAllowedNextStatuses(
  params: Omit<TransitionContext, "to">
): TicketStatus[] {
  const candidates = VALID_TRANSITIONS[params.from] ?? [];
  return candidates.filter(
    (to) => canTransition({ ...params, to }).allowed
  );
}
