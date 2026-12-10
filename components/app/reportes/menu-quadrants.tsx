import { ChessKnight, Dog, type LucideIcon, Puzzle, Star } from "lucide-react";
import { QUADRANTS, type Quadrant } from "@/lib/menu-engineering";

/** Ícono de cada cuadrante: junto con el texto, evita depender solo del color. */
export const QUADRANT_ICON: Record<Quadrant, LucideIcon> = { star: Star, horse: ChessKnight, puzzle: Puzzle, dog: Dog };

/**
 * Colores propios de esta sección (no tocan chart-1..5): verde, ámbar, azul y terracota, derivados de
 * los tokens y oscuros para que se lean como texto sobre blanco y como fondo de texto blanco.
 */
export const QUADRANT_VARS = {
  "--menu-star": "var(--color-brand-600)",
  "--menu-horse": "var(--color-warning-strong)",
  "--menu-puzzle": "var(--color-info-text)",
  "--menu-dog": "color-mix(in oklab, var(--color-danger-text) 70%, var(--color-warning-strong))",
} as React.CSSProperties;

export const quadrantColor = (q: Quadrant) => `var(--menu-${q})`;

export function QuadrantBadge({ quadrant }: { quadrant: Quadrant }) {
  const Icon = QUADRANT_ICON[quadrant];
  const color = quadrantColor(quadrant);
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap"
      style={{ color, backgroundColor: `color-mix(in oklab, ${color} 9%, var(--color-white))` }}
    >
      <Icon className="size-3.5" aria-hidden />
      {QUADRANTS[quadrant].label}
    </span>
  );
}
