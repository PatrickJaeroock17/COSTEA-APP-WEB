// Comparación Tradicional vs ABC: el mismo plan calculado con y sin las bases por actividad.
import { type AllocationBasis, type PlanAllocation, type PlanInput, type PlanResult, calculatePlan } from "./costing";
import { type Dec, type Key, ZERO, sum } from "./decimal";

export interface AbcRow {
  id: Key;
  name: string;
  unit: string;
  quantity: Dec;
  /** Costo completo por porción repartiendo todo con bases generales. */
  traditional: Dec | null;
  /** Costo completo por porción repartiendo por actividad los gastos que lo indican. */
  abc: Dec | null;
  /** abc − traditional: positivo = con ABC el plato cuesta más. */
  difference: Dec | null;
  /** Diferencia sobre el costo tradicional, como fracción (0.05 = 5 %). */
  percent: Dec | null;
}

export interface AbcComparison {
  /** false = ningún gasto usa «Por actividad»: no hay nada que comparar. */
  applies: boolean;
  rows: AbcRow[];
  /** Importe por actividad que ningún plato absorbe; si es > 0, el costo ABC está incompleto. */
  unassigned: Dec;
  traditional: PlanResult;
  abc: PlanResult;
}

/** Lo que un gasto por actividad le cambia a un plato, todo por porción. */
export interface AbcReason {
  id: string;
  name: string;
  activity: string;
  /** Minutos que el plato dedica a la actividad. */
  minutes: Dec;
  /** Parte del gasto que se lleva el plato con ABC, como fracción. */
  share: Dec;
  traditional: Dec;
  abc: Dec;
  difference: Dec;
}

/** Gasto por gasto, de dónde sale la diferencia de un plato; del que más pesa al que menos. */
export function abcReasons({ traditional, abc }: AbcComparison, lineId: Key): AbcReason[] {
  const row = abc.rows.find((r) => String(r.id) === String(lineId));
  if (!row || row.quantity.isZero()) return [];
  const before = new Map(traditional.allocations.map((a) => [a.id, a]));
  const perPortion = (a: PlanAllocation | undefined) => (a?.exact.get(row.id) ?? ZERO).div(row.quantity);
  return abc.allocations
    .filter((a) => a.basis === "activity")
    .map((a) => {
      const base = a.bases.get(row.id) ?? ZERO;
      const total = sum(a.bases.values());
      const old = perPortion(before.get(a.id));
      const now = perPortion(a);
      return {
        id: a.id,
        name: a.name,
        activity: a.activity ?? "",
        minutes: base.div(row.quantity),
        share: total.isZero() ? ZERO : base.div(total),
        traditional: old,
        abc: now,
        difference: now.minus(old),
      };
    })
    .filter((r) => !r.traditional.isZero() || !r.abc.isZero())
    .sort((a, b) => b.difference.abs().cmp(a.difference.abs()));
}

/**
 * `fallback` es la base general con la que se reparten, en el lado tradicional, los gastos que hoy
 * son «Por actividad» (no guardan una base anterior).
 */
export function compareAbc(data: PlanInput, fallback: AllocationBasis = "equivalent"): AbcComparison {
  const byActivity = data.concepts.filter((c) => c.basis === "activity");
  const abc = calculatePlan(data);
  const traditional = calculatePlan({
    ...data,
    concepts: data.concepts.map((c) => (c.basis === "activity" ? { ...c, basis: fallback } : c)),
  });
  const ids = new Set(byActivity.map((c) => c.id));
  const before = new Map(traditional.rows.map((r) => [r.id, r.complete]));
  return {
    applies: byActivity.length > 0,
    rows: abc.rows.map((r) => {
      const old = before.get(r.id) ?? null;
      const difference = old && r.complete ? r.complete.minus(old) : null;
      return {
        id: r.id,
        name: r.name,
        unit: r.unit,
        quantity: r.quantity,
        traditional: old,
        abc: r.complete,
        difference,
        percent: difference && old && !old.isZero() ? difference.div(old) : null,
      };
    }),
    unassigned: sum(abc.allocations.filter((a) => ids.has(a.id)).map((a) => a.unassigned)),
    traditional,
    abc,
  };
}
