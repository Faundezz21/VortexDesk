import { describe, expect, it } from "vitest";
import { validateUploadFile } from "./uploads";

describe("validacion de archivos adjuntos (lib/uploads.ts)", () => {
  it("acepta extensiones seguras dentro del limite de 10 mb", () => {
    expect(validateUploadFile({ name: "captura.png", size: 1024 })).toEqual({
      ok: true,
      safeExt: ".png",
    });
    expect(validateUploadFile({ name: "reporte.PDF", size: 500_000 })).toEqual({
      ok: true,
      safeExt: ".pdf",
    });
    expect(validateUploadFile({ name: "error.log", size: 2048 })).toEqual({
      ok: true,
      safeExt: ".log",
    });
  });

  it("rechaza ejecutables, scripts o archivos sin extension", () => {
    const exe = validateUploadFile({ name: "malware.exe", size: 512 });
    expect(exe.ok).toBe(false);

    const sh = validateUploadFile({ name: "script.sh", size: 128 });
    expect(sh.ok).toBe(false);

    const noExt = validateUploadFile({ name: "archivo", size: 128 });
    expect(noExt.ok).toBe(false);
  });

  it("rechaza archivos mayores a 10 mb", () => {
    const tooBig = validateUploadFile({
      name: "dump.zip",
      size: 10 * 1024 * 1024 + 1,
    });
    expect(tooBig.ok).toBe(false);
  });
});
