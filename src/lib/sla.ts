import type { SlaHealth, TicketPriority, TicketStatus } from "./types";

/**
 * Horas de SLA por prioridad:
 * - BAJA: 48h
 * - MEDIA: 24h
 * - ALTA: 8h
 * - CRITICA: 2h
 */
export const SLA_HOURS_BY_PRIORITY: Record<TicketPriority, number> = {
  BAJA: 48,
  MEDIA: 24,
  ALTA: 8,
  CRITICA: 2,
};

/**
 * Umbral de porcentaje restante del SLA para considerar el ticket "Por vencer" (25%).
 */
export const SLA_WARNING_THRESHOLD_RATIO = 0.25;

export interface SlaEvaluation {
  health: SlaHealth;
  label: string;
  dueAt: Date;
  totalWindowMs: number;
  remainingMs: number;
  percentRemaining: number;
  isBreached: boolean;
}

/**
 * Calcula la fecha límite de SLA sumando las horas correspondientes a la prioridad.
 */
export function calculateSlaDeadline(
  createdAt: Date,
  priority: TicketPriority
): Date {
  const hours = SLA_HOURS_BY_PRIORITY[priority];
  return new Date(createdAt.getTime() + hours * 60 * 60 * 1000);
}

/**
 * Evalúa el estado actual del SLA de un ticket de forma pura y determinista.
 */
export function evaluateSlaStatus(params: {
  createdAt: Date;
  priority: TicketPriority;
  status: TicketStatus;
  dueAt?: Date | null;
  resolvedAt?: Date | null;
  now?: Date;
}): SlaEvaluation {
  const {
    createdAt,
    priority,
    status,
    dueAt: explicitDueAt,
    resolvedAt,
    now = new Date(),
  } = params;

  const dueAt = explicitDueAt ?? calculateSlaDeadline(createdAt, priority);
  const totalWindowMs = SLA_HOURS_BY_PRIORITY[priority] * 60 * 60 * 1000;

  const isFinished = status === "RESUELTO" || status === "CERRADO";
  const referenceTime = isFinished ? (resolvedAt ?? now) : now;
  const remainingMs = dueAt.getTime() - referenceTime.getTime();
  const isBreached = remainingMs < 0;

  const rawPercent =
    totalWindowMs > 0 ? Math.round((remainingMs / totalWindowMs) * 100) : 0;
  const percentRemaining = Math.max(0, Math.min(100, rawPercent));

  if (isFinished) {
    if (isBreached) {
      return {
        health: "VENCIDO",
        label: "Vencido",
        dueAt,
        totalWindowMs,
        remainingMs,
        percentRemaining: 0,
        isBreached: true,
      };
    }
    return {
      health: "CUMPLIDO",
      label: "Cumplido",
      dueAt,
      totalWindowMs,
      remainingMs,
      percentRemaining,
      isBreached: false,
    };
  }

  if (isBreached) {
    return {
      health: "VENCIDO",
      label: "Vencido",
      dueAt,
      totalWindowMs,
      remainingMs,
      percentRemaining: 0,
      isBreached: true,
    };
  }

  const warningThresholdMs = totalWindowMs * SLA_WARNING_THRESHOLD_RATIO;
  if (remainingMs <= warningThresholdMs) {
    return {
      health: "POR_VENCER",
      label: "Por vencer",
      dueAt,
      totalWindowMs,
      remainingMs,
      percentRemaining,
      isBreached: false,
    };
  }

  return {
    health: "EN_TIEMPO",
    label: "En tiempo",
    dueAt,
    totalWindowMs,
    remainingMs,
    percentRemaining,
    isBreached: false,
  };
}

/**
 * Formatea el tiempo restante o excedido en una cadena legible en español.
 */
export function formatSlaRemaining(remainingMs: number): string {
  const absMs = Math.abs(remainingMs);
  const totalMinutes = Math.floor(absMs / (60 * 1000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  const formatted =
    hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

  return remainingMs < 0 ? `Excedido por ${formatted}` : `Restan ${formatted}`;
}
