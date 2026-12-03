// Merma real: derrames, caídas, vencidos… Se guarda como una salida del kardex cuya referencia es
// «Merma · motivo · código», así descuenta stock sin cambiar el esquema de la base.
import { type Dec, ZERO } from "@/lib/costing/decimal";
import { type Movement, ledger } from "@/lib/costing/inventory";

export const WASTE_REASONS = ["Derrame o caída", "Vencido", "Mal estado", "Otro"] as const;
export type WasteReason = (typeof WASTE_REASONS)[number];

const PREFIX = "Merma · ";

export const wasteReference = (reason: WasteReason, token: string) => `${PREFIX}${reason} · ${token}`;

/** Motivo de una salida por merma; null si el movimiento es otra cosa. */
export function wasteReason(m: { kind: string; reference: string }): string | null {
  return m.kind === "out" && m.reference.startsWith(PREFIX) ? m.reference.slice(PREFIX.length).split(" · ")[0] : null;
}

export type WasteLine = { materialId: string; reason: string; quantity: Dec; value: Dec; pending: boolean };
export type WasteMonth = { month: string; value: Dec; pending: boolean; lines: WasteLine[] };

/**
 * Merma por mes (AAAA-MM, del más reciente al más antiguo), por insumo y motivo. El valor es el costo con
 * que salió del kardex; si la valoración está pendiente se marca y no se suma una cifra inventada.
 */
export function monthlyWaste<M extends Movement & { reference: string }>(movements: M[]): WasteMonth[] {
  const byMaterial = new Map<string, M[]>();
  for (const m of movements) byMaterial.set(String(m.materialId), [...(byMaterial.get(String(m.materialId)) ?? []), m]);
  const months = new Map<string, Map<string, WasteLine>>();
  for (const [materialId, list] of byMaterial) {
    for (const row of ledger(list)) {
      const reason = wasteReason(row.movement);
      if (!reason) continue;
      const month = row.movement.movementOn.slice(0, 7);
      const lines = months.get(month) ?? new Map<string, WasteLine>();
      const key = `${materialId}|${reason}`;
      const line = lines.get(key) ?? { materialId, reason, quantity: ZERO, value: ZERO, pending: false };
      line.quantity = line.quantity.plus(row.movement.quantity);
      if (row.cost) line.value = line.value.plus(row.cost);
      else line.pending = true;
      lines.set(key, line);
      months.set(month, lines);
    }
  }
  return [...months]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, map]) => {
      const lines = [...map.values()];
      return { month, lines, value: lines.reduce((total, l) => total.plus(l.value), ZERO), pending: lines.some((l) => l.pending) };
    });
}
