import "server-only";
import { createClient } from "@/lib/supabase/server";
import { listActivities } from "@/lib/costing/activities";
import type { ConceptBasis, ConceptKind } from "@/lib/costing/costing";
import { fetchAll } from "@/lib/data/materials";

export type ConceptRow = {
  id: number;
  period_id: number;
  name: string;
  reference_key: string | null;
  kind: ConceptKind;
  amount: string;
  basis: ConceptBasis;
  /** Solo con base "activity". */
  activity: string | null;
  behavior: "fixed" | "variable";
  justification: string;
  targets: number[];
  active: boolean;
};

const COLUMNS = "id, period_id, name, reference_key, kind, amount::text, basis, activity, behavior, justification, targets, active";

export async function getConcepts(restaurantId: string, periodId: number): Promise<ConceptRow[]> {
  const supabase = await createClient();
  return fetchAll<ConceptRow>((a, b) =>
    supabase.from("cost_concepts").select(COLUMNS).eq("restaurant_id", restaurantId).eq("period_id", periodId).order("name").range(a, b) as never,
  );
}

export async function getConcept(restaurantId: string, id: number): Promise<ConceptRow | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("cost_concepts").select(COLUMNS).eq("restaurant_id", restaurantId).eq("id", id).maybeSingle();
  return (data as unknown as ConceptRow) ?? null;
}

/** Actividades de la última receta de cada plato, para elegir la de un gasto ABC. */
export async function getActivities(restaurantId: string): Promise<string[]> {
  const supabase = await createClient();
  const [versions, work] = await Promise.all([
    fetchAll<{ id: number; product_id: number; number: number }>((a, b) =>
      supabase.from("recipe_versions").select("id, product_id, number").eq("restaurant_id", restaurantId).order("id").range(a, b) as never,
    ),
    fetchAll<{ recipe_id: number; operations: { activity: string }[] }>((a, b) =>
      supabase.from("recipe_work").select("recipe_id, operations").eq("restaurant_id", restaurantId).order("recipe_id").range(a, b) as never,
    ),
  ]);
  const latest = new Map<number, { id: number; number: number }>();
  for (const v of versions) if (v.number > (latest.get(v.product_id)?.number ?? 0)) latest.set(v.product_id, v);
  const current = new Set([...latest.values()].map((v) => v.id));
  return listActivities(work.filter((w) => current.has(w.recipe_id)).flatMap((w) => w.operations.map((o) => o.activity)));
}

/** Platos del restaurante para elegir destinatarios. */
export async function getProductChoices(restaurantId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("products").select("id, name, active").eq("restaurant_id", restaurantId).order("name");
  return (data ?? []) as { id: number; name: string; active: boolean }[];
}
