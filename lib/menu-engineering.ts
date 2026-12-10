// Ingeniería de menú (Kasavana y Smith): clasifica los platos del plan según su popularidad y su margen.
// Función pura: parte de lo que ya calculó el motor (PlanResult) y no vuelve a costear nada.
//
// Margen de contribución por porción = precio neto (sin IGV) − materiales (CMP).
// Solo los materiales cambian al vender una porción más:
//  - La mano de obra no se resta. Es planilla mensual fija: incluso «por porción» el motor divide un sueldo
//    fijo, y la parte ociosa es costo del periodo. El punto de equilibrio también la trata como fija.
//  - Los gastos marcados «variable» tampoco: el plan los prorratea entre platos, no los causa cada porción.
//    (El punto de equilibrio sí los resta, porque mira el total del mes.)
import { D, type Dec, type Key, sum } from "@/lib/costing/decimal";

export type Quadrant = "star" | "horse" | "puzzle" | "dog";

export const QUADRANTS: Record<Quadrant, { label: string; plural: string; rule: string; action: string }> = {
  star: { label: "Estrella", plural: "Estrellas", rule: "Popular y margen alto", action: "Mantén su calidad y su visibilidad en la carta." },
  horse: { label: "Caballo", plural: "Caballos", rule: "Popular y margen bajo", action: "Sube el precio con cuidado, reduce la porción o ajusta la receta." },
  puzzle: { label: "Puzzle", plural: "Puzzles", rule: "Poco popular y margen alto", action: "Promociónalo, dale mejor lugar en la carta o revisa su precio." },
  dog: { label: "Perro", plural: "Perros", rule: "Poco popular y margen bajo", action: "Rediseña la receta o retíralo, salvo que aporte variedad." },
};

/** Con menos platos, los promedios no dicen nada útil. */
export const MIN_DISHES = 4;

/** «Cerca del límite»: menos de 0.50 (moneda) del margen promedio o de 0.5 puntos del corte de popularidad. */
const NEAR_MARGIN = "0.5";
const NEAR_MIX = "0.005";

/** Lo que se lee de cada línea del plan; lo cumple `PlanRow` del motor. */
export type MenuInput = {
  id: Key;
  name: string;
  unit: string;
  quantity: Dec;
  cmp: Dec;
  price: { net: Dec; margin: Dec | null } | null;
};

/** Todo como texto decimal, para pasarlo al cliente. */
export type MenuDish = {
  id: string;
  /** Número del plato en el gráfico y la tabla: 1 = el de más porciones. */
  number: number;
  name: string;
  quantity: string;
  /** Parte de las porciones del plan (0–1). */
  mix: string;
  net: string;
  contribution: string;
  /** Margen completo del motor (0–1), solo como referencia. */
  fullMargin: string | null;
  quadrant: Quadrant;
  negative: boolean;
  /** A menos de NEAR_MARGIN o NEAR_MIX de un corte: un cambio chico lo mueve de cuadrante. */
  nearLimit: boolean;
  /** Estimado: ganancia mensual si el precio neto sube 1 sin cambiar el volumen. Solo caballos y perros. */
  impact: string | null;
};

export type MenuEngineering = {
  /** `empty`: ningún plato evaluable; `few`: menos de MIN_DISHES; `ok`: hay matriz. */
  status: "empty" | "few" | "ok";
  dishes: MenuDish[];
  /** Cortes: popularidad (0–1) y margen promedio ponderado por porciones. */
  popularity: string | null;
  average: string | null;
  withoutPortions: string[];
  withoutPrice: string[];
  mixedUnits: boolean;
};

export function menuEngineering(rows: MenuInput[]): MenuEngineering {
  const withoutPortions = rows.filter((r) => !r.quantity.gt(0)).map((r) => r.name);
  const withoutPrice = rows.filter((r) => r.quantity.gt(0) && !r.price).map((r) => r.name);
  const sold = rows
    .filter((r) => r.quantity.gt(0) && r.price)
    .map((r) => ({ ...r, net: r.price!.net, contribution: r.price!.net.minus(r.cmp) }))
    .sort((a, b) => b.quantity.cmp(a.quantity) || a.name.localeCompare(b.name, "es"));
  const base = { withoutPortions, withoutPrice, mixedUnits: new Set(sold.map((r) => r.unit)).size > 1 };
  if (sold.length < MIN_DISHES) {
    return { ...base, status: sold.length ? "few" : "empty", dishes: [], popularity: null, average: null };
  }

  const n = sold.length;
  const total = sum(sold.map((r) => r.quantity));
  const weighted = sum(sold.map((r) => r.contribution.times(r.quantity)));
  // Los cortes se comparan multiplicando, sin dividir, y el margen a 10 decimales:
  // así un empate exacto no cae en «bajo» por el último dígito. Empatar cuenta como alto.
  const isPopular = (q: Dec) => q.times(n).times(10).gte(total.times(7));
  const isHigh = (cm: Dec) => cm.times(total).toDecimalPlaces(10).gte(weighted.toDecimalPlaces(10));

  const popularity = new D("0.7").div(n);
  const average = weighted.div(total);

  const dishes = sold.map((r, i): MenuDish => {
    const mix = r.quantity.div(total);
    const negative = r.contribution.lt(0);
    const popular = isPopular(r.quantity);
    const high = isHigh(r.contribution);
    const quadrant: Quadrant = negative ? "dog" : popular ? (high ? "star" : "horse") : high ? "puzzle" : "dog";
    return {
      id: String(r.id),
      number: i + 1,
      name: r.name,
      quantity: r.quantity.toFixed(),
      mix: mix.toFixed(),
      net: r.net.toFixed(),
      contribution: r.contribution.toFixed(),
      fullMargin: r.price!.margin?.toFixed() ?? null,
      quadrant,
      negative,
      // Con margen negativo es perro pase lo que pase con los cortes.
      nearLimit: !negative && (r.contribution.minus(average).abs().lt(NEAR_MARGIN) || mix.minus(popularity).abs().lt(NEAR_MIX)),
      // Porciones × 1 de aumento.
      impact: quadrant === "horse" || quadrant === "dog" ? r.quantity.toFixed() : null,
    };
  });

  return {
    ...base,
    status: "ok",
    dishes,
    popularity: popularity.toFixed(),
    average: average.toFixed(),
  };
}

/* ---------------- orden de la tabla ---------------- */

export type MenuSortKey = "name" | "quantity" | "mix" | "contribution" | "quadrant" | "impact";
export type MenuSort = { key: MenuSortKey; desc: boolean };

const QUADRANT_ORDER = Object.keys(QUADRANTS) as Quadrant[];

/** Copia ordenada; los platos sin impacto van siempre al final de esa columna. */
export function sortDishes(dishes: MenuDish[], { key, desc }: MenuSort): MenuDish[] {
  const sign = desc ? -1 : 1;
  return [...dishes].sort((a, b) => {
    if (key === "impact" && (a.impact === null || b.impact === null)) {
      return Number(a.impact === null) - Number(b.impact === null) || a.number - b.number;
    }
    const order =
      key === "name"
        ? a.name.localeCompare(b.name, "es")
        : key === "quadrant"
          ? QUADRANT_ORDER.indexOf(a.quadrant) - QUADRANT_ORDER.indexOf(b.quadrant)
          : new D(a[key]!).cmp(b[key]!);
    return sign * order || a.number - b.number;
  });
}

/* ---------------- eje del gráfico ---------------- */

/** Eje con aire alrededor de los valores y marcas redondas (pasos de 1, 2 o 5) dentro de él. Solo para dibujar. */
export function niceAxis(values: number[], { fromZero = false, pad = 0.12 } = {}): { domain: [number, number]; ticks: number[] } {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = high - low || Math.abs(high) || 1;
  const min = fromZero && low >= 0 ? 0 : low - span * pad;
  const max = high + span * pad;
  const raw = (max - min) / 5;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw)!;
  const first = Math.ceil(min / step);
  const last = Math.floor(max / step);
  const ticks = Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toFixed(6)));
  return { domain: [min, max], ticks };
}
