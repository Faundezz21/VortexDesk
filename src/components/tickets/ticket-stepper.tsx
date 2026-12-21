import { Check } from "lucide-react";
import { TICKET_STATUS_LABELS, type TicketStatus } from "@/lib/types";

const STEPS: TicketStatus[] = [
  "ABIERTO",
  "EN_PROGRESO",
  "ESPERANDO_CLIENTE",
  "RESUELTO",
  "CERRADO",
];

export function TicketStepper({ status }: { status: TicketStatus }) {
  const currentIndex = STEPS.indexOf(status);

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs">
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        Flujo del ticket
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {STEPS.map((step, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;

          return (
            <div key={step} className="flex items-center gap-2">
              <div
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                  isCurrent
                    ? "border-slate-900 bg-slate-900 text-white"
                    : isCompleted
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-slate-50 text-slate-400"
                }`}
              >
                {isCompleted ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <span className="text-[10px] font-bold">{index + 1}</span>
                )}
                <span>{TICKET_STATUS_LABELS[step]}</span>
              </div>
              {index < STEPS.length - 1 && (
                <span className="hidden text-slate-300 sm:inline">→</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
