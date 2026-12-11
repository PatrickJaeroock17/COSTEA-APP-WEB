// Pestañas de Reportes y alertas del Resumen. Solo lee lo que ya calculó el motor (PlanResult) y la
// merma registrada: no hay fórmulas nuevas, solo comparaciones contra cero.
import { type AbcDatum, signedMoney } from "@/lib/abc-view";
import type { Dec } from "@/lib/costing/decimal";
import type { PlanResult } from "@/lib/costing/costing";
import { formatMoney } from "@/lib/format";

export const REPORT_TABS = ["resumen", "platos", "personal", "ventas"] as const;
export type ReportTab = (typeof REPORT_TABS)[number];

/** Pestaña pedida en la URL, o Resumen si no existe. */
export const reportTab = (value: string | null | undefined): ReportTab => (REPORT_TABS as readonly string[]).find((t) => t === value) as ReportTab | undefined ?? "resumen";

/** Clave de mes de la merma («2026-12») para un periodo. */
export const monthKey = (period: { year: number; month: number }) => `${period.year}-${String(period.month).padStart(2, "0")}`;

export type ReportAlert = {
  tone: "danger" | "warn" | "info" | "ok";
  title: string;
  text: string;
  /** Pestaña donde está el detalle. */
  tab: ReportTab;
};

const list = (names: string[]) => (names.length <= 3 ? names.join(", ") : `${names.slice(0, 3).join(", ")} y ${names.length - 3} más`);
const platos = (n: number) => (n === 1 ? "1 plato" : `${n} platos`);

/** Lo que hay que mirar del mes, de lo más grave a lo informativo. Si no hay nada, una sola alerta «en orden». */
export function reportAlerts(
  result: Pick<PlanResult, "rows" | "staff" | "totals">,
  currency: string,
  waste?: { label: string; value: Dec; pending: boolean } | null,
  /** Platos cuyo costo cambia de forma relevante con ABC. */
  abcChanges: AbcDatum[] = [],
): ReportAlert[] {
  const t = result.totals;
  const alerts: ReportAlert[] = [];

  const losing = result.rows.filter((r) => r.price?.margin?.isNegative());
  if (losing.length) {
    alerts.push({
      tone: "danger",
      title: `${platos(losing.length)} con margen negativo`,
      text: `${list(losing.map((r) => r.name))}: el precio no cubre su costo completo.`,
      tab: "platos",
    });
  }

  const over = result.staff.filter((s) => s.excess.gt(0) || s.excessUnits.gt(0));
  if (over.length) {
    alerts.push({
      tone: "danger",
      title: over.length === 1 ? "1 trabajador sobrecargado" : `${over.length} trabajadores sobrecargados`,
      text: `${list(over.map((s) => s.name))}: el plan pide más de lo que tienen disponible.`,
      tab: "personal",
    });
  }

  const unpriced = result.rows.filter((r) => !r.price);
  if (unpriced.length) {
    alerts.push({
      tone: "warn",
      title: `${platos(unpriced.length)} sin precio`,
      text: `${list(unpriced.map((r) => r.name))}: sin precio no se puede saber su margen.`,
      tab: "platos",
    });
  }

  if (t.idle.gt(0)) {
    alerts.push({
      tone: "warn",
      title: `Mano de obra no absorbida: ${formatMoney(t.idle, currency)}`,
      text: "Horas pagadas que el plan no usa. Es costo del mes aunque no entre en ningún plato.",
      tab: "personal",
    });
  }

  if (t.unassigned.gt(0)) {
    alerts.push({
      tone: "warn",
      title: `CIF y gastos sin asignar: ${formatMoney(t.unassigned, currency)}`,
      text: "Algún concepto no tiene base para repartirse entre los platos.",
      tab: "personal",
    });
  }

  if (abcChanges.length) {
    alerts.push({
      tone: "info",
      title: `Con ABC cambia el costo de ${platos(abcChanges.length)}`,
      text: `${list(abcChanges.map((d) => `${d.name} (${signedMoney(d.difference, currency)})`))}: revisa si su precio sigue alcanzando.`,
      tab: "platos",
    });
  }

  if (waste && (waste.value.gt(0) || waste.pending)) {
    alerts.push({
      tone: "info",
      title: `Merma de ${waste.label}: ${formatMoney(waste.value, currency)}`,
      text: waste.pending ? "Hay pérdidas sin valor todavía. Se informa aparte: no entra en el costo de los platos." : "Se informa aparte: no entra en el costo de los platos.",
      tab: "ventas",
    });
  }

  return alerts.length ? alerts : [{ tone: "ok", title: "Todo en orden", text: "Todos los platos tienen precio y margen positivo, y el personal alcanza.", tab: "platos" }];
}
