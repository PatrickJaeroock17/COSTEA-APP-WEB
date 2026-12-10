// Gastos del mes (legacy: forms/planning.py ConceptForm y routes/planning.py concept_edit).
import { Bike, Droplet, Flame, Megaphone, Store, Tag, Zap, type LucideIcon } from "lucide-react";
import { parseAmount } from "@/lib/materials";
import type { ConceptBasis, ConceptKind } from "@/lib/costing/costing";

export const KINDS: { value: ConceptKind; label: string; short: string }[] = [
  { value: "cif", label: "Costo indirecto de fabricación (CIF)", short: "CIF" },
  { value: "admin", label: "Gasto administrativo", short: "Administración" },
  { value: "sales", label: "Gasto de ventas", short: "Ventas" },
  { value: "finance", label: "Gastos financieros", short: "Financieros" },
  { value: "other", label: "Otros gastos operativos", short: "Otros" },
];

export const BASES: { value: ConceptBasis; label: string; hint: string }[] = [
  { value: "equivalent", label: "Unidades equivalentes", hint: "Porciones del plan × factor de equivalencia." },
  { value: "mod", label: "Minutos de mano de obra directa", hint: "Según los minutos que cada plato usa de MOD." },
  { value: "sales", label: "Ventas de referencia sin IGV", hint: "Según la venta de referencia de cada plato." },
  { value: "activity", label: "Por actividad (ABC)", hint: "Según los minutos que cada plato dedica a una actividad de su receta." },
];

export const BEHAVIORS = [
  { value: "fixed", label: "Fijo" },
  { value: "variable", label: "Variable" },
] as const;

/** Nombre o comprobante normalizado (legacy: " ".join(x.casefold().split())). */
export const normalize = (s: string) => s.toLocaleLowerCase("es").split(/\s+/).filter(Boolean).join(" ");

/** Íconos por palabra clave del nombre del concepto; gana la primera regla que coincide. */
const CONCEPT_ICONS: { words: string[]; icon: LucideIcon }[] = [
  { words: ["alquiler", "alquileres", "arriendo", "local"], icon: Store },
  { words: ["publicidad", "marketing", "anuncio", "anuncios"], icon: Megaphone },
  { words: ["delivery", "reparto", "repartos"], icon: Bike },
  { words: ["luz", "electricidad", "electrica", "electrico"], icon: Zap },
  { words: ["agua"], icon: Droplet },
  { words: ["gas", "glp"], icon: Flame },
];

/** Ícono de un concepto de gasto según su nombre (palabras completas, sin mayúsculas ni tildes); `Tag` si no coincide. */
export function conceptIcon(name: string): LucideIcon {
  const words = new Set(
    name
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLocaleLowerCase("es")
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean),
  );
  return CONCEPT_ICONS.find((r) => r.words.some((w) => words.has(w)))?.icon ?? Tag;
}

export interface ConceptValues {
  name: string;
  referenceKey: string;
  kind: ConceptKind;
  amount: string;
  behavior: "fixed" | "variable";
  basis: ConceptBasis;
  /** Solo con base "activity"; en las demás va en null. */
  activity: string | null;
  justification: string;
  targets: number[];
  active: boolean;
}

export function parseConcept(input: Record<string, unknown> & { targets?: unknown[] }): { value: ConceptValues } | { errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const name = String(input.name ?? "").trim();
  const reference = String(input.referenceKey ?? "").trim();
  const justification = String(input.justification ?? "").trim();
  const kind = String(input.kind ?? "") as ConceptKind;
  const basis = String(input.basis ?? "") as ConceptBasis;
  const activity = String(input.activity ?? "").trim().replace(/\s+/g, " ");
  const behavior = String(input.behavior ?? "") as ConceptValues["behavior"];
  if (!name) errors.name = "Escribe el concepto.";
  else if (name.length > 180) errors.name = "Usa hasta 180 caracteres.";
  if (reference.length > 180) errors.referenceKey = "Usa hasta 180 caracteres.";
  if (!KINDS.some((k) => k.value === kind)) errors.kind = "Elige la clasificación.";
  if (!BASES.some((b) => b.value === basis)) errors.basis = "Elige la base de distribución.";
  if (basis === "activity" && !activity) errors.activity = "Elige la actividad que genera este gasto.";
  else if (basis === "activity" && activity.length > 180) errors.activity = "Usa hasta 180 caracteres.";
  if (!BEHAVIORS.some((b) => b.value === behavior)) errors.behavior = "Elige si es fijo o variable.";
  if (!justification) errors.justification = "Explica el origen del importe y por qué esa base.";
  else if (justification.length > 500) errors.justification = "Usa hasta 500 caracteres.";
  const amount = parseAmount(input.amount);
  if ("error" in amount) errors.amount = amount.error;
  const targets = [...new Set((input.targets ?? []).map(Number))];
  if (targets.some((t) => !Number.isInteger(t) || t <= 0)) errors.targets = "Platos inválidos.";
  if (Object.keys(errors).length) return { errors };
  return {
    value: {
      name,
      // La referencia guardada es el comprobante normalizado o, si no hay, el nombre (legacy: reference).
      referenceKey: normalize(reference || name),
      kind,
      amount: (amount as { value: string }).value,
      behavior,
      basis,
      activity: basis === "activity" ? activity : null,
      justification,
      targets,
      active: input.active === true || input.active === "on",
    },
  };
}
