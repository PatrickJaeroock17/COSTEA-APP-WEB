"use client";

// Gráficos de Reportes, repartidos entre las pestañas. Cada gráfico es su propio chunk (next/dynamic),
// así Recharts solo se descarga en esta página. Los datos llegan ya calculados desde el servidor.
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";

const skeleton = (h: string) =>
  function ChartSkeleton() {
    return <div className={cn("animate-pulse rounded-2xl bg-surface motion-reduce:animate-none", h)} aria-busy="true" aria-label="Cargando gráfico" />;
  };

export const CostPerPortionChart = dynamic(() => import("./cost-per-portion-chart"), {
  ssr: false,
  loading: skeleton("h-64"),
});
export const CostCompositionChart = dynamic(() => import("./cost-composition-chart"), {
  ssr: false,
  loading: skeleton("h-56"),
});
export const MarginChart = dynamic(() => import("./margin-chart"), {
  ssr: false,
  loading: skeleton("h-64"),
});
export const MenuMatrixChart = dynamic(() => import("./menu-matrix-chart"), {
  ssr: false,
  loading: skeleton("h-[340px] sm:h-[400px]"),
});
export const MenuConveyor = dynamic(() => import("./menu-conveyor"), {
  ssr: false,
  loading: skeleton("h-[420px]"),
});
export const AbcChart = dynamic(() => import("./abc-chart"), {
  ssr: false,
  loading: skeleton("h-56"),
});
export const BudgetChart = dynamic(() => import("./budget-chart"), {
  ssr: false,
  loading: skeleton("h-60"),
});
export const CapacityChart = dynamic(() => import("./capacity-chart"), {
  ssr: false,
  loading: skeleton("h-40"),
});
