"use client";

import * as React from "react";
import { Plus, Shield } from "lucide-react";
import {
  createUserAction,
  updateUserRoleAction,
} from "@/app/actions/users";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { USER_ROLE_LABELS, type UserRole } from "@/lib/types";

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdTickets: number;
  assignedTickets: number;
  createdAt: string;
}

export function UsersClient({
  users,
  currentUserId,
}: {
  users: AdminUserRow[];
  currentUserId: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createUserAction(formData);
      if (res?.error) setError(res.error);
      else setOpen(false);
    });
  }

  function handleRoleChange(userId: string, role: UserRole) {
    setError(null);
    startTransition(async () => {
      const res = await updateUserRoleAction(userId, role);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Usuarios y Roles
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Administra cuentas locales y permisos de acceso (Cliente, Agente,
            Admin).
          </p>
        </div>

        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          Nuevo usuario
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <Table>
          <TableHeader className="bg-slate-50/70">
            <TableRow>
              <TableHead>Usuario</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Tickets creados</TableHead>
              <TableHead>Tickets asignados</TableHead>
              <TableHead>Cambiar rol</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u.id}>
                <TableCell>
                  <div className="font-medium text-slate-900">
                    {u.name}
                    {u.id === currentUserId && (
                      <span className="ml-2 text-xs text-slate-400">(tú)</span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">{u.email}</div>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      u.role === "ADMIN"
                        ? "purple"
                        : u.role === "AGENTE"
                          ? "info"
                          : "secondary"
                    }
                  >
                    <Shield className="h-3 w-3" />
                    {USER_ROLE_LABELS[u.role]}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-slate-600">
                  {u.createdTickets}
                </TableCell>
                <TableCell className="text-sm text-slate-600">
                  {u.assignedTickets}
                </TableCell>
                <TableCell>
                  <Select
                    aria-label={`Rol de ${u.name}`}
                    value={u.role}
                    disabled={pending || u.id === currentUserId}
                    onChange={(e) =>
                      handleRoleChange(u.id, e.target.value as UserRole)
                    }
                    className="w-40"
                  >
                    <option value="CLIENTE">Cliente</option>
                    <option value="AGENTE">Agente</option>
                    <option value="ADMIN">Administrador</option>
                  </Select>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Crear nuevo usuario"
        description="La contraseña se almacena cifrada con bcrypt en PostgreSQL."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700" htmlFor="u-name">
              Nombre completo
            </label>
            <Input id="u-name" name="name" required />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700" htmlFor="u-email">
              Correo electrónico
            </label>
            <Input id="u-email" name="email" type="email" required />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700" htmlFor="u-pass">
                Contraseña
              </label>
              <Input
                id="u-pass"
                name="password"
                type="password"
                minLength={6}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700" htmlFor="u-role">
                Rol
              </label>
              <Select id="u-role" name="role" defaultValue="AGENTE">
                <option value="CLIENTE">Cliente</option>
                <option value="AGENTE">Agente</option>
                <option value="ADMIN">Administrador</option>
              </Select>
            </div>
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
              {pending ? "Creando..." : "Crear usuario"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
