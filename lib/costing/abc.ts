// Comparación Tradicional vs ABC: el mismo plan calculado con y sin las bases por actividad.
import { type AllocationBasis, type PlanInput, type PlanResult, calculatePlan } from "./costing";
import { type Dec, type Key, sum } from "./decimal";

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
