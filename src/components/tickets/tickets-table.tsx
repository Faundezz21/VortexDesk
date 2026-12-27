"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowRight, ChevronLeft, ChevronRight, Download, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import type { TicketPriority, TicketStatus } from "@/lib/types";
import {
  TicketPriorityBadge,
  TicketSlaBadge,
  TicketStatusBadge,
} from "./status-badges";

export interface TicketRow {
  id: string;
  number: number;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: string;
  createdAt: string;
  slaDueAt: string;
  resolvedAt: string | null;
  authorName: string;
  assigneeName: string | null;
  messagesCount: number;
}

const PRIORITY_WEIGHT: Record<TicketPriority, number> = {
  BAJA: 1,
  MEDIA: 2,
  ALTA: 3,
  CRITICA: 4,
};

const QUICK_VIEWS = [
  { value: "ACTIVE", label: "Pendientes" },
  { value: "DONE", label: "Resueltos" },
  { value: "ALL", label: "Todos" },
] as const;

export function TicketsTable({
  data,
  counts,
  page,
  totalPages,
  totalFiltered,
}: {
  data: TicketRow[];
  counts: { ACTIVE: number; DONE: number; ALL: number };
  page: number;
  totalPages: number;
  totalFiltered: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const qParam = searchParams.get("q") ?? "";
  const statusParam = searchParams.get("status") ?? "ACTIVE";
  const priorityParam = searchParams.get("priority") ?? "ALL";
  const unassignedParam = searchParams.get("unassigned") === "true";
  const sortParam = searchParams.get("sort") ?? "createdAt";
  const dirParam = searchParams.get("dir") === "asc" ? "asc" : "desc";

  const [searchInput, setSearchInput] = React.useState(qParam);

  React.useEffect(() => {
    setSearchInput(qParam);
  }, [qParam]);

  const updateUrlParams = React.useCallback(
    (updates: Record<string, string | null>, resetPage = true) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (!value || value === "ALL") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }
      if (resetPage && !("page" in updates)) {
        params.delete("page");
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== qParam) {
        updateUrlParams({ q: searchInput.trim() || null });
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput, qParam, updateUrlParams]);

  const sorting: SortingState = React.useMemo(
    () => [{ id: sortParam, desc: dirParam === "desc" }],
    [sortParam, dirParam]
  );

  const columns = React.useMemo<ColumnDef<TicketRow>[]>(
    () => [
      {
        accessorKey: "title",
        header: "Ticket",
        cell: ({ row }) => (
          <div className="max-w-md py-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-slate-400">
                #{row.original.number}
              </span>
              <Link
                href={`/tickets/${row.original.id}`}
                onClick={(e) => e.stopPropagation()}
                className="font-semibold text-slate-900 hover:text-sky-700"
              >
                {row.original.title}
              </Link>
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {row.original.authorName} · {row.original.category}
              {row.original.assigneeName
                ? ` · Asignado a ${row.original.assigneeName}`
                : " · Sin asignar"}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Estado",
        cell: ({ row }) => <TicketStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "priority",
        header: "Prioridad",
        sortingFn: (a, b) =>
          PRIORITY_WEIGHT[a.original.priority] -
          PRIORITY_WEIGHT[b.original.priority],
        cell: ({ row }) => (
          <TicketPriorityBadge priority={row.original.priority} />
        ),
      },
      {
        accessorKey: "slaDueAt",
        header: "SLA",
        cell: ({ row }) => (
          <TicketSlaBadge
            createdAt={row.original.createdAt}
            priority={row.original.priority}
            status={row.original.status}
            dueAt={row.original.slaDueAt}
            resolvedAt={row.original.resolvedAt}
          />
        ),
      },
      {
        accessorKey: "createdAt",
        header: "",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-2">
            <Link
              href={`/tickets/${row.original.id}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Ver
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        ),
      },
    ],
    []
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: (updater) => {
      const next = typeof updater === "function" ? updater(sorting) : updater;
      const first = next[0];
      if (first) {
        updateUrlParams({
          sort: first.id,
          dir: first.desc ? "desc" : "asc",
        });
      }
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const hasFilters =
    qParam !== "" ||
    unassignedParam ||
    (statusParam !== "ACTIVE" && statusParam !== "ALL") ||
    priorityParam !== "ALL";

  const exportParams = new URLSearchParams();
  if (qParam) exportParams.set("q", qParam);
  if (statusParam) exportParams.set("status", statusParam);
  if (priorityParam !== "ALL") exportParams.set("priority", priorityParam);
  if (unassignedParam) exportParams.set("unassigned", "true");

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex w-fit rounded-lg border border-slate-200 bg-white p-1">
          {QUICK_VIEWS.map((view) => {
            const active = statusParam === view.value && !unassignedParam;
            return (
              <button
                key={view.value}
                type="button"
                onClick={() =>
                  updateUrlParams({ status: view.value, unassigned: null })
                }
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span>{view.label}</span>
                <span
                  className={`rounded-full px-1.5 text-[10px] font-semibold ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {counts[view.value]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-1 items-center justify-end gap-2 sm:max-w-lg">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar por # o asunto..."
              className="pl-9"
            />
          </div>

          <Select
            aria-label="Filtrar por prioridad"
            value={priorityParam}
            onChange={(e) => updateUrlParams({ priority: e.target.value })}
            className="w-32"
          >
            <option value="ALL">Prioridad</option>
            <option value="CRITICA">Crítica</option>
            <option value="ALTA">Alta</option>
            <option value="MEDIA">Media</option>
            <option value="BAJA">Baja</option>
          </Select>

          <a
            href={`/api/tickets/export?${exportParams.toString()}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100"
            title="Descargar lista filtrada en CSV"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden md:inline">CSV</span>
          </a>

          {hasFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchInput("");
                updateUrlParams({
                  q: null,
                  status: "ACTIVE",
                  priority: null,
                  unassigned: null,
                });
              }}
              title="Restablecer filtros"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <Table>
          <TableHeader className="bg-slate-50/70">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-28 text-center text-slate-500"
                >
                  No hay tickets en esta vista.
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  onClick={() => router.push(`/tickets/${row.original.id}`)}
                  className="cursor-pointer hover:bg-slate-50"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            Página <strong>{page}</strong> de <strong>{totalPages}</strong> ·{" "}
            {totalFiltered} resultados
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() =>
                updateUrlParams({ page: String(page - 1) }, false)
              }
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Anterior
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() =>
                updateUrlParams({ page: String(page + 1) }, false)
              }
            >
              Siguiente
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
