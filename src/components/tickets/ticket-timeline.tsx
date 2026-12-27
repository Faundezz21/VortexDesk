"use client";

import * as React from "react";
import { Activity, Lock, MessageSquare, Paperclip, Send, Zap } from "lucide-react";
import { addTicketMessageAction } from "@/app/actions/tickets";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AGENT_RESPONSE_MACROS } from "@/lib/macros";
import type { UserRole } from "@/lib/types";

export interface TimelineAttachment {
  id: string;
  filename: string;
  sizeBytes: number;
}

export interface TimelineMessage {
  kind: "message";
  id: string;
  content: string;
  isInternal: boolean;
  createdAt: string;
  authorName: string;
  authorRole: UserRole;
  attachments: TimelineAttachment[];
}

export interface TimelineAudit {
  kind: "audit";
  id: string;
  description: string;
  createdAt: string;
}

export type TimelineItem = TimelineMessage | TimelineAudit;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function TicketTimeline({
  ticketId,
  items,
  currentUserRole,
  canReply,
}: {
  ticketId: string;
  items: TimelineItem[];
  currentUserRole: UserRole;
  canReply: boolean;
}) {
  const isStaff = currentUserRole === "AGENTE" || currentUserRole === "ADMIN";
  const [isInternal, setIsInternal] = React.useState(false);
  const [content, setContent] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const formRef = React.useRef<HTMLFormElement>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set("ticketId", ticketId);
    formData.set("content", content);
    formData.set("isInternal", String(isStaff && isInternal));

    startTransition(async () => {
      const res = await addTicketMessageAction(formData);
      if (res?.error) {
        setError(res.error);
      } else {
        formRef.current?.reset();
        setContent("");
        setIsInternal(false);
      }
    });
  }

  function applyMacro(macroText: string) {
    setContent((prev) => (prev.trim() ? `${prev.trim()}\n\n${macroText}` : macroText));
  }

  return (
    <div className="space-y-6">
      <div className="relative space-y-4 before:absolute before:bottom-3 before:left-4 before:top-3 before:w-px before:bg-slate-200">
        {items.length === 0 ? (
          <div className="relative rounded-xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Aún no hay respuestas ni eventos registrados en este ticket.
          </div>
        ) : (
          items.map((item) => {
            if (item.kind === "audit") {
              return (
                <div
                  key={`audit-${item.id}`}
                  className="relative flex items-center gap-3 pl-1 text-xs text-slate-500"
                >
                  <div className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-2xs">
                    <Activity className="h-3 w-3" />
                  </div>
                  <div className="flex-1 rounded-lg bg-slate-100/70 px-3 py-1.5">
                    <span className="font-medium text-slate-700">
                      {item.description}
                    </span>
                  </div>
                  <time className="shrink-0 text-[11px] text-slate-400">
                    {new Date(item.createdAt).toLocaleString("es-ES", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                </div>
              );
            }

            if (item.isInternal && !isStaff) {
              return null;
            }

            return (
              <div
                key={`msg-${item.id}`}
                className={`relative ml-8 rounded-xl border p-4 shadow-xs transition-shadow hover:shadow-sm ${
                  item.isInternal
                    ? "border-amber-300 bg-amber-50/95"
                    : "border-slate-200/90 bg-white"
                }`}
              >
                <div
                  className={`absolute -left-8 top-4 flex h-7 w-7 items-center justify-center rounded-full border text-[10px] font-bold shadow-2xs ${
                    item.isInternal
                      ? "border-amber-300 bg-amber-200 text-amber-950"
                      : item.authorRole === "CLIENTE"
                        ? "border-slate-200 bg-slate-100 text-slate-700"
                        : "border-slate-900 bg-slate-900 text-white"
                  }`}
                >
                  {initials(item.authorName)}
                </div>

                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {item.authorName}
                    </span>
                    {item.isInternal ? (
                      <Badge variant="warning">
                        <Lock className="h-3 w-3" />
                        Nota interna (solo staff)
                      </Badge>
                    ) : (
                      <Badge variant="outline">
                        <MessageSquare className="h-3 w-3" />
                        Respuesta pública
                      </Badge>
                    )}
                  </div>
                  <time className="text-xs text-slate-500">
                    {new Date(item.createdAt).toLocaleString("es-ES", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                </div>

                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                  {item.content}
                </p>

                {item.attachments.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-200/70 pt-3">
                    {item.attachments.map((att) => (
                      <a
                        key={att.id}
                        href={`/api/uploads/${att.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Paperclip className="h-3 w-3 text-slate-400" />
                        {att.filename}
                        <span className="text-slate-400">
                          ({Math.max(1, Math.round(att.sizeBytes / 1024))} KB)
                        </span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {canReply && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className={`rounded-xl border p-4 shadow-xs transition-colors ${
            isInternal
              ? "border-amber-300 bg-amber-50/75"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              {isInternal ? "Escribir nota interna" : "Responder al hilo"}
            </h3>

            {isStaff && (
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setIsInternal(false)}
                  className={`rounded-md px-3 py-1 font-medium transition-colors cursor-pointer ${
                    !isInternal
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Respuesta pública
                </button>
                <button
                  type="button"
                  onClick={() => setIsInternal(true)}
                  className={`inline-flex items-center gap-1 rounded-md px-3 py-1 font-medium transition-colors cursor-pointer ${
                    isInternal
                      ? "bg-amber-400 text-amber-950 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Lock className="h-3 w-3" />
                  Nota interna
                </button>
              </div>
            )}
          </div>

          {isStaff && !isInternal && (
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <Zap className="h-3 w-3 text-amber-500" />
                Macros:
              </span>
              {AGENT_RESPONSE_MACROS.map((macro) => (
                <button
                  key={macro.id}
                  type="button"
                  onClick={() => applyMacro(macro.content)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {macro.label}
                </button>
              ))}
            </div>
          )}

          {error && (
            <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <Textarea
            name="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              isInternal
                ? "Escribe una nota interna visible únicamente para Agentes y Administradores..."
                : "Escribe una respuesta visible para el cliente..."
            }
            required
          />

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Input
              name="files"
              type="file"
              multiple
              className="max-w-xs text-xs"
            />
            <Button type="submit" disabled={pending}>
              <Send className="h-3.5 w-3.5" />
              {pending
                ? "Enviando..."
                : isInternal
                  ? "Guardar nota interna"
                  : "Enviar respuesta"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
