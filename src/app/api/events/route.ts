import { auth } from "@/lib/auth";
import { subscribeTicketEvents } from "@/lib/sse";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return new Response("No autorizado", { status: 401 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (data: string) => {
        controller.enqueue(encoder.encode(data));
      };

      // Ping inicial para confirmar conexión
      send(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

      const unsubscribe = subscribeTicketEvents((event) => {
        send(`event: ticket\ndata: ${JSON.stringify(event)}\n\n`);
      });

      const keepAlive = setInterval(() => {
        try {
          send(`: keepalive\n\n`);
        } catch {
          clearInterval(keepAlive);
        }
      }, 25000);

      request.signal.addEventListener("abort", () => {
        clearInterval(keepAlive);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Ya cerrado
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
