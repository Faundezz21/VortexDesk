"use client";

import * as React from "react";
import { Trash2, UserPlus } from "lucide-react";
import {
  assignTicketAction,
  changeTicketPriorityAction,
  changeTicketStatusAction,
  deleteTicketAction,
} from "@/app/actions/tickets";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { getAllowedNextStatuses } from "@/lib/state-machine";
import {
  TICKET_STATUS_LABELS,
  type TicketPriority,
  type TicketStatus,
  type UserRole,
} from "@/lib/types";

interface StaffOption {
  id: string;
  name: string;
}

export function TicketControls({
  ticketId,
  status,
  priority,
  assigneeId,
  closedAt,
  actorId,
  actorRole,
  isTicketOwner,
  staffMembers,
}: {
  ticketId: string;
  status: TicketStatus;
  priority: TicketPriority;
  assigneeId: string | null;
  closedAt: string | null;
  actorId: string;
  actorRole: UserRole;
  isTicketOwner: boolean;
  staffMembers: StaffOption[];
}) {
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const isStaff = actorRole === "AGENTE" || actorRole === "ADMIN";
  const isAdmin = actorRole === "ADMIN";

  const allowedNext = getAllowedNextStatuses({
    from: status,
    actorRole,
    isTicketOwner,
    closedAt: closedAt ? new Date(closedAt) : null,
  });

  function handleStatusChange(next: TicketStatus) {
    setError(null);
    startTransition(async () => {
      const res = await changeTicketStatusAction(ticketId, next);
      if (res?.error) setError(res.error);
    });
  }

  function handlePriorityChange(next: TicketPriority) {
    setError(null);
    startTransition(async () => {
      const res = await changeTicketPriorityAction(ticketId, next);
      if (res?.error) setError(res.error);
    });
  }

  function handleAssigneeChange(nextId: string) {
    setError(null);
    startTransition(async () => {
      const res = await assignTicketAction(ticketId, nextId || null);
      if (res?.error) setError(res.error);
    });
  }

  function handleDelete() {
    if (!window.confirm("¿Eliminar este ticket y sus adjuntos de forma permanente?")) {
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await deleteTicketAction(ticketId);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <Card className="border-slate-200/90">
      <CardHeader className="pb-3">
        <CardTitle>Acciones y Flujo</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Siguiente paso
          </div>
          {allowedNext.length === 0 ? (
            <p className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs text-slate-500">
              {actorRole === "CLIENTE" && status === "ABIERTO"
                ? "Un agente revisará tu ticket pronto para pasarlo a En progreso."
                : actorRole === "CLIENTE" && status === "ESPERANDO_CLIENTE"
                  ? "Responde en el hilo abajo para reanudar el ticket automáticamente."
                  : "No hay transiciones disponibles para tu rol en este estado."}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {allowedNext.map((next) => (
                <Button
                  key={next}
                  type="button"
                  variant={
                    next === "CERRADO" || next === "RESUELTO"
                      ? "default"
                      : "outline"
                  }
                  size="sm"
                  disabled={pending}
                  onClick={() => handleStatusChange(next)}
                  className="justify-start"
                >
                  Pasar a {TICKET_STATUS_LABELS[next]}
                </Button>
              ))}
            </div>
          )}
        </div>

        {isStaff && (
          <>
            <div className="space-y-1.5 border-t border-slate-100 pt-3">
              <label
                htmlFor="priority-select"
                className="text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Prioridad (recalcula SLA)
              </label>
              <Select
                id="priority-select"
                value={priority}
                disabled={pending}
                onChange={(e) =>
                  handlePriorityChange(e.target.value as TicketPriority)
                }
              >
                <option value="BAJA">Baja (48h)</option>
                <option value="MEDIA">Media (24h)</option>
                <option value="ALTA">Alta (8h)</option>
                <option value="CRITICA">Crítica (2h)</option>
              </Select>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-3">
              <label
                htmlFor="assignee-select"
                className="text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Agente asignado
              </label>
              <Select
                id="assignee-select"
                value={assigneeId ?? ""}
                disabled={pending}
                onChange={(e) => handleAssigneeChange(e.target.value)}
              >
                <option value="">Sin asignar</option>
                {staffMembers.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </Select>

              {assigneeId !== actorId && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={pending}
                  onClick={() => handleAssigneeChange(actorId)}
                  className="w-full justify-center"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Asignarme este ticket
                </Button>
              )}
            </div>
          </>
        )}

        {isAdmin && (
          <div className="border-t border-slate-100 pt-3">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={pending}
              onClick={handleDelete}
              className="w-full justify-center"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Eliminar ticket
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
