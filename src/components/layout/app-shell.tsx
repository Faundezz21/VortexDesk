"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Activity,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Inbox,
  Layers,
  LogOut,
  Mail,
  Menu,
  Users,
  UserX,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { VortexLogo } from "@/components/brand/vortex-logo";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { SidebarCounts } from "@/lib/ticket-queries";
import { USER_ROLE_LABELS, type UserRole } from "@/lib/types";

function getInitials(nameOrEmail: string): string {
  const clean = nameOrEmail.trim();
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function AppShell({
  user,
  counts,
  children,
}: {
  user: {
    name?: string | null;
    email?: string | null;
    role: UserRole;
  };
  counts?: SidebarCounts;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const statusParam = searchParams.get("status") ?? "ACTIVE";
  const unassignedParam = searchParams.get("unassigned") === "true";
  const isStaff = user.role === "AGENTE" || user.role === "ADMIN";
  const isAdmin = user.role === "ADMIN";
  const displayName = user.name ?? user.email ?? "Usuario";

  const ticketViews = [
    {
      label: "Pendientes",
      href: "/tickets",
      icon: Clock,
      badge: counts?.pendingCount,
      active:
        pathname === "/tickets" &&
        !unassignedParam &&
        (statusParam === "ACTIVE" || !searchParams.get("status")),
    },
    ...(isStaff
      ? [
          {
            label: "Sin asignar",
            href: "/tickets?status=ALL&unassigned=true",
            icon: UserX,
            badge: counts?.unassignedCount,
            active: pathname === "/tickets" && unassignedParam,
          },
        ]
      : []),
    {
      label: "Resueltos",
      href: "/tickets?status=DONE",
      icon: CheckCircle2,
      badge: undefined,
      active:
        pathname === "/tickets" && !unassignedParam && statusParam === "DONE",
    },
    {
      label: "Todos los tickets",
      href: "/tickets?status=ALL",
      icon: Layers,
      badge: undefined,
      active:
        pathname === "/tickets" && !unassignedParam && statusParam === "ALL",
    },
  ];

  const moduleLinks = [
    {
      label: "Dashboard",
      href: "/dashboard",
      icon: BarChart3,
      badge: undefined,
      active: pathname === "/dashboard",
    },
    {
      label: "Monitor SLA",
      href: "/sla",
      icon: Activity,
      badge: counts?.slaRiskCount,
      active: pathname === "/sla",
    },
    {
      label: "Base de conocimiento",
      href: "/kb",
      icon: BookOpen,
      badge: undefined,
      active: pathname === "/kb",
    },
    ...(isAdmin
      ? [
          {
            label: "Usuarios y roles",
            href: "/admin/users",
            icon: Users,
            badge: undefined,
            active: pathname === "/admin/users",
          },
        ]
      : []),
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div className="overflow-y-auto">
        <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-5">
          <Link href="/tickets" onClick={() => setMobileOpen(false)}>
            <VortexLogo size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden cursor-pointer"
            aria-label="Cerrar menú"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-4">
          <div className="space-y-1">
            <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Bandeja de tickets
            </div>
            {ticketViews.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    item.active
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 ${
                        item.active ? "text-sky-400" : "text-slate-400"
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                        item.active
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="space-y-1">
            <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Módulos
            </div>
            {moduleLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    item.active
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 ${
                        item.active ? "text-sky-400" : "text-slate-400"
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                        item.active
                          ? "bg-amber-400 text-amber-950"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="space-y-1">
            <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Herramientas
            </div>
            <a
              href="http://localhost:8025"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <span className="inline-flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-slate-400" />
                Mailpit
              </span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                :8025
              </span>
            </a>
          </div>
        </div>
      </div>

      <div className="space-y-3 border-t border-slate-200/80 p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
            {getInitials(displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-slate-900">
              {displayName}
            </div>
            <div className="truncate text-[11px] text-slate-500">
              {user.email}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Badge
            variant={
              user.role === "ADMIN"
                ? "purple"
                : user.role === "AGENTE"
                  ? "info"
                  : "secondary"
            }
          >
            {USER_ROLE_LABELS[user.role]}
          </Badge>
          <form action={logoutAction}>
            <Button
              type="submit"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-slate-600 hover:text-slate-900"
            >
              <LogOut className="h-3.5 w-3.5" />
              Salir
            </Button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-slate-200 bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-slate-200/80 bg-white px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
            aria-label="Abrir menú"
          >
            <Menu className="h-5 w-5" />
            <Inbox className="h-4 w-4 text-sky-600" />
            <span className="text-sm font-semibold text-slate-900">
              VortexDesk
            </span>
          </button>
          <Badge variant="secondary">{USER_ROLE_LABELS[user.role]}</Badge>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6">
          {children}
        </main>

        <Footer />
      </div>
    </div>
  );
}
