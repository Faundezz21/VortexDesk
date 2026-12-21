import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const UPLOAD_DIR = path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? "./uploads");
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface SavedFileMeta {
  filename: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
}

export async function saveUploadedFiles(
  files: File[]
): Promise<SavedFileMeta[]> {
  const validFiles = files.filter((f) => f && f.size > 0);
  if (validFiles.length === 0) return [];

  await mkdir(UPLOAD_DIR, { recursive: true });
  const saved: SavedFileMeta[] = [];

  for (const file of validFiles) {
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new Error(
        `El archivo "${file.name}" supera el límite máximo de 10 MB.`
      );
    }

    const safeExt = path.extname(file.name).replace(/[^a-zA-Z0-9.]/g, "");
    const storedName = `${randomUUID()}${safeExt}`;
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
