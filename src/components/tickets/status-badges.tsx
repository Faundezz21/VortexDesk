import { AlertTriangle, CheckCircle2, Clock, Flame } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { evaluateSlaStatus, formatSlaRemaining } from "@/lib/sla";
import {
  TICKET_PRIORITY_LABELS,
  TICKET_STATUS_LABELS,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/types";

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const variantMap: Record<
    TicketStatus,
    "info" | "purple" | "warning" | "success" | "secondary"
  > = {
    ABIERTO: "info",
    EN_PROGRESO: "purple",
    ESPERANDO_CLIENTE: "warning",
    RESUELTO: "success",
    CERRADO: "secondary",
  };

  return (
    <Badge variant={variantMap[status]}>
      {TICKET_STATUS_LABELS[status]}
    </Badge>
  );
}

export function TicketPriorityBadge({ priority }: { priority: TicketPriority }) {
  const variantMap: Record<
    TicketPriority,
    "secondary" | "info" | "warning" | "danger"
  > = {
    BAJA: "secondary",
    MEDIA: "info",
    ALTA: "warning",
    CRITICA: "danger",
  };

  return (
    <Badge variant={variantMap[priority]}>
      {priority === "CRITICA" && <Flame className="h-3 w-3" />}
      {TICKET_PRIORITY_LABELS[priority]}
    </Badge>
  );
}

export function TicketSlaBadge({
  createdAt,
  priority,
  status,
  dueAt,
  resolvedAt,
  showRemaining = true,
  showBar = false,
}: {
  createdAt: Date | string;
  priority: TicketPriority;
  status: TicketStatus;
  dueAt?: Date | string | null;
  resolvedAt?: Date | string | null;
  showRemaining?: boolean;
  showBar?: boolean;
}) {
  const evaluation = evaluateSlaStatus({
    createdAt: new Date(createdAt),
    priority,
    status,
    dueAt: dueAt ? new Date(dueAt) : null,
    resolvedAt: resolvedAt ? new Date(resolvedAt) : null,
  });

  const variantMap = {
    EN_TIEMPO: "success",
    POR_VENCER: "warning",
    VENCIDO: "danger",
    CUMPLIDO: "outline",
  } as const;

  const barColorMap = {
    EN_TIEMPO: "bg-emerald-500",
    POR_VENCER: "bg-amber-500",
    VENCIDO: "bg-red-500",
    CUMPLIDO: "bg-emerald-500",
  } as const;

  const Icon =
    evaluation.health === "VENCIDO"
      ? AlertTriangle
      : evaluation.health === "CUMPLIDO"
        ? CheckCircle2
        : Clock;

  return (
    <div className="inline-flex flex-col gap-1">
      <Badge variant={variantMap[evaluation.health]} className="w-fit">
        <Icon className="h-3 w-3" />
        {evaluation.label}
      </Badge>
      {showBar && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all ${barColorMap[evaluation.health]}`}
            style={{
              width: `${evaluation.health === "VENCIDO" ? 100 : evaluation.percentRemaining}%`,
            }}
          />
        </div>
      )}
      {showRemaining && evaluation.health !== "CUMPLIDO" && (
        <span className="text-[11px] font-medium text-slate-500">
          {formatSlaRemaining(evaluation.remainingMs)}
        </span>
      )}
    </div>
  );
}
