export type UserRole = "CLIENTE" | "AGENTE" | "ADMIN";

export type TicketStatus =
  | "ABIERTO"
  | "EN_PROGRESO"
  | "ESPERANDO_CLIENTE"
  | "RESUELTO"
  | "CERRADO";

export type TicketPriority = "BAJA" | "MEDIA" | "ALTA" | "CRITICA";

export type SlaHealth = "EN_TIEMPO" | "POR_VENCER" | "VENCIDO" | "CUMPLIDO";

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  ABIERTO: "Abierto",
  EN_PROGRESO: "En progreso",
  ESPERANDO_CLIENTE: "Esperando cliente",
  RESUELTO: "Resuelto",
  CERRADO: "Cerrado",
};

export const TICKET_PRIORITY_LABELS: Record<TicketPriority, string> = {
  BAJA: "Baja",
  MEDIA: "Media",
  ALTA: "Alta",
  CRITICA: "Crítica",
};

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  CLIENTE: "Cliente",
  AGENTE: "Agente",
  ADMIN: "Administrador",
};
