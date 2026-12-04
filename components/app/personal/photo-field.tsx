"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Camera, Trash2, UserRound } from "lucide-react";
import { PHOTO_SIZE } from "@/lib/employee-photo";
import { cn } from "@/lib/utils";

/** Recorta al centro en cuadrado y achica a PHOTO_SIZE px en WebP (queda muy por debajo de 1 MB). */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(PHOTO_SIZE, side);
  canvas.getContext("2d")!.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  if (!blob || blob.type !== "image/webp") throw new Error("webp");
  return blob;
}

/**
 * Foto del trabajador dentro del formulario: envía el archivo ya achicado en el campo "photo"
 * y "removePhoto=1" si se quita la foto actual. Sin foto, el avatar ilustrado o las iniciales siguen igual.
 */
export function PhotoField({ name, currentUrl, error }: { name: string; currentUrl?: string | null; error?: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const pickRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const shown = preview ?? (removed ? null : currentUrl ?? null);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setProblem(null);
    setBusy(true);
    try {
      const blob = await shrink(file);
      const dt = new DataTransfer();
      dt.items.add(new File([blob], "foto.webp", { type: "image/webp" }));
      fileRef.current!.files = dt.files;
      setPreview(URL.createObjectURL(blob));
      setRemoved(false);
    } catch {
      setProblem("No pudimos leer esa imagen. Prueba con una foto JPG o PNG.");
    } finally {
      setBusy(false);
      if (pickRef.current) pickRef.current.value = "";
    }
  }

  function onRemove() {
    if (fileRef.current) fileRef.current.value = "";
    setPreview(null);
    setRemoved(Boolean(currentUrl));
    setProblem(null);
  }

  const message = problem ?? error;
  return (
    <fieldset className="sm:col-span-2">
      <legend className="text-sm font-bold text-ink">Foto (opcional)</legend>
      <div className="mt-1.5 flex flex-wrap items-center gap-4">
        <span className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-surface">
          {shown ? (
            <Image src={shown} alt={`Vista previa de la foto de ${name || "el trabajador"}`} fill sizes="80px" unoptimized className="object-cover" />
          ) : (
            <UserRound className="size-8 text-subtle" aria-hidden />
          )}
        </span>
        <div className="flex flex-wrap gap-2">
          <label className={cn("inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-bold text-primary hover:bg-brand-50", busy && "pointer-events-none opacity-60")}>
            <Camera className="size-4" aria-hidden />
            {busy ? "Preparando…" : shown ? "Cambiar foto" : "Subir foto"}
            <input ref={pickRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(ev) => onPick(ev.target.files?.[0])} />
          </label>
          {shown && (
            <button type="button" onClick={onRemove} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-danger-text hover:bg-danger-soft">
              <Trash2 className="size-4" aria-hidden />
              Quitar foto
            </button>
          )}
        </div>
      </div>
      <input ref={fileRef} type="file" name="photo" hidden tabIndex={-1} aria-hidden />
      {removed && <input type="hidden" name="removePhoto" value="1" />}
      <p className="mt-1.5 text-xs text-muted-foreground">{removed ? "La foto se quitará al guardar." : "Se recorta en cuadrado. Sin foto se usa su avatar."}</p>
      {message && (
        <p role="alert" className="mt-1 text-xs font-semibold text-danger-text">
          {message}
        </p>
      )}
    </fieldset>
  );
}
