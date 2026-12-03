import "server-only";
import { createClient } from "@/lib/supabase/server";
import { type MovementRow, fetchAll, getUnits, toMovement } from "@/lib/data/materials";
import { materialName } from "@/lib/materials";
import { monthlyWaste } from "@/lib/waste";

/** Merma registrada del restaurante, por mes, con el nombre y la unidad de cada insumo. */
export async function getWasteReport(restaurantId: string) {
  const supabase = await createClient();
  const [movements, materials, units] = await Promise.all([
    fetchAll<MovementRow>((a, b) =>
      supabase
        .from("inventory_movements")
        .select("id, material_id, movement_on, kind, quantity::text, unit_cost::text, reference, voided, sale_id, plan_id")
        .eq("restaurant_id", restaurantId)
        .eq("voided", false)
        .order("id")
        .range(a, b) as never,
    ),
    fetchAll<{ id: number; name: string; variety: string | null; base_unit_code: string }>((a, b) =>
      supabase.from("materials").select("id, name, variety, base_unit_code").eq("restaurant_id", restaurantId).order("id").range(a, b),
    ),
    getUnits(supabase, restaurantId),
  ]);
  const info = new Map(
    materials.map((m) => [String(m.id), { name: materialName(m), unit: units.byCode.get(m.base_unit_code)?.symbol ?? m.base_unit_code }]),
  );
  return monthlyWaste(movements.map(toMovement)).map((month) => ({
    ...month,
    lines: month.lines.map((l) => ({ ...l, ...info.get(l.materialId)! })).sort((a, b) => a.name.localeCompare(b.name, "es")),
  }));
}
