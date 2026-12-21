"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Radio } from "lucide-react";

export function RealtimeListener({ ticketId }: { ticketId?: string }) {
  const router = useRouter();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const source = new EventSource("/api/events");

    source.addEventListener("connected", () => {
      setConnected(true);
    });

    source.addEventListener("ticket", (event) => {
      try {
        const data = JSON.parse(event.data) as { ticketId?: string };
        if (!ticketId || data.ticketId === ticketId) {
          router.refresh();
        }
      } catch {
        router.refresh();
      }
    });

    source.onerror = () => {
      setConnected(false);
    };

    return () => {
      source.close();
    };
  }, [router, ticketId]);

  return (
    <div
      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600"
      title="Actualizaciones en tiempo real vía Server-Sent Events (SSE)"
    >
      <Radio
        className={`h-3 w-3 ${
          connected ? "text-emerald-500 animate-pulse" : "text-slate-400"
        }`}
      />
      <span>{connected ? "SSE en vivo" : "Reconectando..."}</span>
    </div>
  );
}
