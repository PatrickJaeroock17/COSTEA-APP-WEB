"use client";

import { useEffect, useRef, useState } from "react";
import { Printer, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Secciones imprimibles. `key` coincide con el `data-print` de la página; `main` sale marcada. */
const SECTIONS = [
  { key: "resumen", label: "Resumen del mes (cifras principales)", main: true },
  { key: "costos", label: "Cuadro de costos y precios", main: true },
  { key: "grafico-costo", label: "Gráfico: costo por porción y precio", main: true },
  { key: "grafico-margen", label: "Gráfico: margen por plato", main: true },
  { key: "conciliacion", label: "Conciliación del periodo", main: true },
  { key: "merma", label: "Merma por mes", main: true },
  { key: "grafico-composicion", label: "Gráfico: composición de los costos", main: false },
  { key: "real", label: "Real vs. presupuesto", main: false },
  { key: "personal", label: "Capacidad del personal", main: false },
  { key: "insumos", label: "Insumos para producir", main: false },
  { key: "distribucion", label: "Distribución de CIF y gastos", main: false },
  { key: "origen", label: "Origen de los costos por plato (largo)", main: false },
];

const DEFAULT = SECTIONS.filter((s) => s.main).map((s) => s.key);

export function PrintButton() {
  const ref = useRef<HTMLDialogElement>(null);
  const [chosen, setChosen] = useState<string[]>(DEFAULT);

  // Los desplegables cerrados no se imprimen: se abren al imprimir y se restauran después.
  useEffect(() => {
    let opened: HTMLDetailsElement[] = [];
    const before = () => {
      opened = [...document.querySelectorAll<HTMLDetailsElement>("details:not([open])")];
      opened.forEach((d) => (d.open = true));
    };
    const after = () => opened.forEach((d) => (d.open = false));
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);

  const hidden = SECTIONS.filter((s) => !chosen.includes(s.key)).map((s) => `[data-print="${s.key}"]`);
  const css = `@page { size: A4 landscape; margin: 12mm; }${hidden.length ? ` @media print { ${hidden.join(", ")} { display: none !important; } }` : ""}`;

  return (
    <div className="print:hidden">
      <style>{css}</style>
      <button type="button" onClick={() => ref.current?.showModal()} className={buttonVariants({ variant: "outline", size: "lg" })}>
        <Printer aria-hidden />
        Imprimir
      </button>
      <dialog ref={ref} aria-labelledby="imprimir-titulo" className="m-auto w-[min(520px,calc(100vw-32px))] rounded-4xl bg-white p-0 text-ink shadow-float backdrop:bg-brand-900/50">
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="imprimir-titulo" className="font-heading text-2xl font-extrabold text-heading">
                ¿Qué quieres imprimir?
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">Ya está marcado lo principal. Hoja A4 horizontal.</p>
            </div>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Cerrar" className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "text-muted-foreground")}>
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <fieldset className="mt-5">
            <legend className="sr-only">Secciones del reporte</legend>
            {SECTIONS.map((s) => (
              <label key={s.key} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  className="size-5 shrink-0 accent-brand-600"
                  checked={chosen.includes(s.key)}
                  onChange={(e) => setChosen((c) => (e.target.checked ? [...c, s.key] : c.filter((k) => k !== s.key)))}
                />
                {s.label}
              </label>
            ))}
          </fieldset>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!chosen.length}
              onClick={() => {
                ref.current?.close();
                window.print();
              }}
              className={buttonVariants({ size: "lg" })}
            >
              <Printer aria-hidden />
              Imprimir o guardar PDF
            </button>
            <button type="button" onClick={() => setChosen(SECTIONS.map((s) => s.key))} className={buttonVariants({ variant: "outline", size: "lg" })}>
              Todo
            </button>
            <button type="button" onClick={() => setChosen(DEFAULT)} className={buttonVariants({ variant: "outline", size: "lg" })}>
              Lo principal
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
