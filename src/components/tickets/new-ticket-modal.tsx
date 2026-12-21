"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { createTicketAction } from "@/app/actions/tickets";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function NewTicketModal() {
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createTicketAction(formData);
      if (res?.error) {
        setError(res.error);
      }
    });
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Nuevo ticket
      </Button>

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Crear nuevo ticket"
        description="El motor de SLA calculará automáticamente la fecha límite según la prioridad."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700" htmlFor="title">
              Asunto
            </label>
            <Input
              id="title"
              name="title"
              placeholder="Ej. Error 500 al generar factura electrónica"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                className="text-sm font-medium text-slate-700"
                htmlFor="priority"
              >
                Prioridad (SLA)
              </label>
              <Select id="priority" name="priority" defaultValue="MEDIA">
                <option value="BAJA">Baja (48h)</option>
                <option value="MEDIA">Media (24h)</option>
                <option value="ALTA">Alta (8h)</option>
                <option value="CRITICA">Crítica (2h)</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label
                className="text-sm font-medium text-slate-700"
                htmlFor="category"
              >
                Categoría
              </label>
              <Select id="category" name="category" defaultValue="Soporte General">
                <option value="Soporte General">Soporte General</option>
                <option value="Infraestructura">Infraestructura</option>
                <option value="Aplicación">Aplicación</option>
                <option value="Accesos">Accesos</option>
                <option value="Seguridad">Seguridad</option>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              className="text-sm font-medium text-slate-700"
              htmlFor="description"
            >
              Descripción detallada
            </label>
            <Textarea
              id="description"
              name="description"
              placeholder="Describe los pasos para reproducir el problema o el detalle de tu solicitud..."
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700" htmlFor="files">
              Adjuntos (opcional, máx. 10 MB c/u)
            </label>
            <Input id="files" name="files" type="file" multiple />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Creando..." : "Crear ticket"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
