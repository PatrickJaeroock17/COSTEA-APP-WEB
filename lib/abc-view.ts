// Presentación de la comparación Tradicional vs ABC; las cifras vienen de lib/costing/abc.ts.
import type { AbcComparison } from "@/lib/costing/abc";
import { D, type Dec } from "@/lib/costing/decimal";
import { formatMoney } from "@/lib/format";

export type AbcDatum = {
  id: string;
  name: string;
  traditional: string;
  abc: string;
  /** Redondeada a céntimos: así un residuo de precisión no se lee como cambio. */
  difference: string;
  percent: string | null;
};

/**
 * Desde cuándo vale la pena avisar un cambio por ABC: basta con llegar a uno de los dos.
 * `monto` es la diferencia por porción; `proporcion`, sobre el costo tradicional (0.02 = 2 %).
 */
export const ABC_CAMBIO_RELEVANTE = { monto: "0.50", proporcion: "0.02" } as const;
const PLATOS_EN_RESUMEN = 5;

export const isRelevantChange = ({ difference, percent }: Pick<AbcDatum, "difference" | "percent">) =>
  new D(difference).abs().gte(ABC_CAMBIO_RELEVANTE.monto) || (percent !== null && new D(percent).abs().gte(ABC_CAMBIO_RELEVANTE.proporcion));

/** Platos con ambos costos, del que más cambia al que menos; los empates, por nombre. */
export function abcDifferences(comparison: AbcComparison): AbcDatum[] {
  return comparison.rows
    .flatMap((r) =>
      r.traditional && r.abc && r.difference
        ? [
            {
              id: String(r.id),
              name: r.name,
              traditional: r.traditional.toFixed(),
              abc: r.abc.toFixed(),
              difference: r.difference.toDecimalPlaces(2).toFixed(),
              percent: r.percent?.toFixed() ?? null,
            },
          ]
        : [],
    )
    .sort((a, b) => Math.abs(Number(b.difference)) - Math.abs(Number(a.difference)) || a.name.localeCompare(b.name, "es"));
}

/** Lo que cuenta el resumen: los cambios relevantes, los que caben en la lista y cuántos quedan fuera. */
export function abcSummary(comparison: AbcComparison) {
  const compared = comparison.applies ? abcDifferences(comparison) : [];
  const relevant = compared.filter(isRelevantChange);
  const shown = relevant.slice(0, PLATOS_EN_RESUMEN);
  return { compared: compared.length, relevant, shown, more: relevant.length - shown.length, minor: compared.length - relevant.length };
}

/** «+S/ 2.00», «−S/ 2.00» o «S/ 0.00». */
export function signedMoney(value: Dec | string, currency: string): string {
  const rounded = Number(value).toFixed(2);
  const text = formatMoney(Number(rounded) === 0 ? "0" : rounded, currency);
  return Number(rounded) > 0 ? `+${text}` : text;
}
