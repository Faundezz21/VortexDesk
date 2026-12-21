"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const kbSchema = z.object({
  title: z.string().min(4, "El título debe tener al menos 4 caracteres").max(160),
  category: z.string().min(2).max(60),
  content: z.string().min(15, "El contenido debe tener al menos 15 caracteres"),
});

export async function createKbArticleAction(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "AGENTE" && session.user.role !== "ADMIN")) {
    return { error: "Solo agentes o administradores pueden publicar artículos." };
  }

  const parsed = kbSchema.safeParse({
    title: String(formData.get("title") ?? "").trim(),
    category: String(formData.get("category") ?? "Soporte General").trim(),
    content: String(formData.get("content") ?? "").trim(),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  await prisma.kbArticle.create({
    data: {
      title: parsed.data.title,
      category: parsed.data.category,
      content: parsed.data.content,
      published: true,
    },
  });

  revalidatePath("/kb");
  return { error: null };
}

export async function deleteKbArticleAction(id: string) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "AGENTE" && session.user.role !== "ADMIN")) {
    return { error: "No autorizado." };
  }

  await prisma.kbArticle.delete({ where: { id } });
  revalidatePath("/kb");
  return { error: null };
}
