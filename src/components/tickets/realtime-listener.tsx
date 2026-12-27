"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Radio, X } from "lucide-react";

const EVENT_MESSAGES: Record<string, string> = {
  "ticket:created": "Se creó un nuevo ticket en la bandeja.",
  "ticket:updated": "Un ticket fue actualizado.",
  "message:created": "Llegó una nueva respuesta en el hilo.",
};

export function RealtimeListener({ ticketId }: { ticketId?: string }) {
  const router = useRouter();
  const [connected, setConnected] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const source = new EventSource("/api/events");
    let hideTimer: ReturnType<typeof setTimeout> | undefined;

    source.addEventListener("connected", () => {
      setConnected(true);
    });

    source.addEventListener("ticket", (event) => {
      try {
        const data = JSON.parse(event.data) as {
          type?: string;
          ticketId?: string;
        };
        if (!ticketId || data.ticketId === ticketId) {
          router.refresh();
          const msg =
            (data.type && EVENT_MESSAGES[data.type]) ||
            "Actualización recibida.";
          setToast(msg);
          if (hideTimer) clearTimeout(hideTimer);
          hideTimer = setTimeout(() => setToast(null), 4000);
        }
      } catch {
        router.refresh();
      }
    });

    source.onerror = () => {
      setConnected(false);
    };

    return () => {
      if (hideTimer) clearTimeout(hideTimer);
      source.close();
    };
  }, [router, ticketId]);

  return (
    <>
      <div
        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600"
        title="Actualizaciones en tiempo real vía Server-Sent Events (SSE)"
      >
        <Radio
          className={`h-3 w-3 ${
            connected ? "animate-pulse text-emerald-500" : "text-slate-400"
          }`}
        />
        <span>{connected ? "SSE en vivo" : "Reconectando..."}</span>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-lg"
        >
          <Bell className="h-4 w-4 text-sky-400" />
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 rounded p-0.5 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Cerrar notificación"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
