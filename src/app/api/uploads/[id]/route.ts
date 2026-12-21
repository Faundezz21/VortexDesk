import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const UPLOAD_DIR = path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? "./uploads");

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await context.params;
  const attachment = await prisma.attachment.findUnique({
    where: { id },
    include: {
      ticket: {
        select: { authorId: true },
      },
      message: {
        select: { isInternal: true },
      },
    },
  });

  if (!attachment) {
    return NextResponse.json({ error: "Archivo no encontrado" }, { status: 404 });
  }

  const isStaff = session.user.role === "AGENTE" || session.user.role === "ADMIN";
  const isOwner = attachment.ticket.authorId === session.user.id;

  if (!isStaff && !isOwner) {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  // Un cliente no puede descargar adjuntos de notas internas
  if (!isStaff && attachment.message?.isInternal) {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  const filePath = path.join(UPLOAD_DIR, path.basename(attachment.storedName));

  try {
    const buffer = await readFile(filePath);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": attachment.mimeType || "application/octet-stream",
        "Content-Disposition": `inline; filename="${encodeURIComponent(attachment.filename)}"`,
        "Content-Length": String(buffer.byteLength),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "El archivo físico no existe en el servidor" },
      { status: 404 }
    );
  }
}
