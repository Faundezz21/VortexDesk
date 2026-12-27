import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const UPLOAD_DIR = path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? "./uploads");
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 mb

export const ALLOWED_UPLOAD_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".pdf",
  ".txt",
  ".log",
  ".csv",
  ".json",
  ".zip",
]);

export interface SavedFileMeta {
  filename: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
}

// valida extension y tamano antes de guardar en disco
export function validateUploadFile(file: {
  name: string;
  size: number;
}): { ok: true; safeExt: string } | { ok: false; error: string } {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      ok: false,
      error: `El archivo "${file.name}" supera el límite máximo de 10 MB.`,
    };
  }

  const safeExt = path
    .extname(file.name)
    .toLowerCase()
    .replace(/[^a-z0-9.]/g, "");

  if (!safeExt || !ALLOWED_UPLOAD_EXTENSIONS.has(safeExt)) {
    return {
      ok: false,
      error: `Tipo de archivo no permitido (${file.name}). Usa imágenes, PDF, TXT, LOG, CSV, JSON o ZIP.`,
    };
  }

  return { ok: true, safeExt };
}

export async function saveUploadedFiles(
  files: File[]
): Promise<SavedFileMeta[]> {
  const validFiles = files.filter((f) => f && f.size > 0);
  if (validFiles.length === 0) return [];

  await mkdir(UPLOAD_DIR, { recursive: true });
  const saved: SavedFileMeta[] = [];

  for (const file of validFiles) {
    const check = validateUploadFile({ name: file.name, size: file.size });
    if (!check.ok) {
      throw new Error(check.error);
    }

    const storedName = `${randomUUID()}${check.safeExt}`;
    const destPath = path.join(UPLOAD_DIR, storedName);

    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(destPath, buffer);

    saved.push({
      filename: file.name,
      storedName,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
    });
  }

  return saved;
}

// elimina archivos fisicos del disco sin fallar si alguno ya no existe
export async function deleteStoredFiles(storedNames: string[]): Promise<void> {
  await Promise.all(
    storedNames.map((name) =>
      unlink(path.join(UPLOAD_DIR, path.basename(name))).catch(() => {})
    )
  );
}
