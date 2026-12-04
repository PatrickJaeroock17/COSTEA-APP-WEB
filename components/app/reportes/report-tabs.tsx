"use client";

// Pestañas de Reportes. Todas las pestañas llegan ya dibujadas desde el servidor: las inactivas se
// ocultan sin perder su ancho (así los gráficos se miden bien) y al imprimir se muestran todas, para
// que el botón «Imprimir» pueda incluir cualquier sección. La pestaña activa vive en `?tab=`.
import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import { type ReportTab, reportTab } from "@/lib/report-summary";
import { cn } from "@/lib/utils";

export type ReportTabItem = { key: ReportTab; label: string; icon: React.ReactNode; content: React.ReactNode };

export function ReportTabs({ tabs }: { tabs: ReportTabItem[] }) {
  const params = useSearchParams();
  const active = reportTab(params.get("tab"));
  const list = useRef<HTMLDivElement>(null);

  const select = (key: ReportTab, focus = false) => {
    const next = new URLSearchParams(params.toString());
    if (key === "resumen") next.delete("tab");
    else next.set("tab", key);
    const query = next.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
    if (focus) list.current?.querySelector<HTMLButtonElement>(`#tab-${key}`)?.focus();
  };

  // Flechas, Inicio y Fin entre pestañas (patrón de pestañas de WAI-ARIA).
  const onKeyDown = (e: React.KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.key === active);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    select(tabs[(to + tabs.length) % tabs.length].key, true);
  };

  return (
    <>
      <div
        ref={list}
        role="tablist"
        aria-label="Secciones del reporte"
        onKeyDown={onKeyDown}
        className="mt-6 flex gap-1 overflow-x-auto rounded-2xl bg-white p-1 shadow-soft ring-1 ring-line print:hidden"
      >
        {tabs.map((t) => (
          <button
            key={t.key}
            id={`tab-${t.key}`}
            type="button"
            role="tab"
            aria-selected={active === t.key}
            aria-controls={`panel-${t.key}`}
            tabIndex={active === t.key ? 0 : -1}
            onClick={() => select(t.key)}
            className={cn(
              "flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-bold transition-colors [&_svg]:size-4",
              active === t.key ? "bg-brand-900 text-white" : "text-ink-soft hover:bg-surface",
            )}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>
      <div className="relative">
        {tabs.map((t) => {
          const shown = active === t.key;
          return (
            <div
              key={t.key}
              id={`panel-${t.key}`}
              role="tabpanel"
              aria-labelledby={`tab-${t.key}`}
              inert={!shown}
              data-tab={t.key}
              className={cn(!shown && "invisible absolute inset-x-0 top-0 h-0 overflow-hidden print:visible print:static print:h-auto print:overflow-visible")}
            >
              {t.content}
            </div>
          );
        })}
      </div>
    </>
  );
}
