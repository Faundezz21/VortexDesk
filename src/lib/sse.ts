export type TicketStreamEvent = {
  type: "ticket:created" | "ticket:updated" | "message:created";
  ticketId: string;
  timestamp: string;
};

type Listener = (event: TicketStreamEvent) => void;

const globalForSse = globalThis as unknown as {
  ticketSseListeners: Set<Listener> | undefined;
};

const listeners = globalForSse.ticketSseListeners ?? new Set<Listener>();
if (process.env.NODE_ENV !== "production") {
  globalForSse.ticketSseListeners = listeners;
}

export function subscribeTicketEvents(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function publishTicketEvent(
  event: Omit<TicketStreamEvent, "timestamp">
): void {
  const fullEvent: TicketStreamEvent = {
    ...event,
    timestamp: new Date().toISOString(),
  };

  for (const listener of listeners) {
    try {
      listener(fullEvent);
    } catch {
      // Ignora listeners desconectados
    }
  }
}
