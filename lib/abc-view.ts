// Presentación de la comparación Tradicional vs ABC; las cifras vienen de lib/costing/abc.ts.
import type { AbcComparison } from "@/lib/costing/abc";
import type { Dec } from "@/lib/costing/decimal";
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

/** Platos con ambos costos, del que más cambia al que menos. */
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
    .sort((a, b) => Math.abs(Number(b.difference)) - Math.abs(Number(a.difference)));
}

/** «+S/ 2.00», «−S/ 2.00» o «S/ 0.00». */
export function signedMoney(value: Dec | string, currency: string): string {
  const rounded = Number(value).toFixed(2);
  const text = formatMoney(Number(rounded) === 0 ? "0" : rounded, currency);
  return Number(rounded) > 0 ? `+${text}` : text;
}
