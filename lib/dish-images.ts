// Imágenes referenciales de platos (public/platos/<slug>.webp). No hay campo de imagen en la base:
// se asocian por el plato de catálogo de origen (source_key "catalogo:N") o, si no, por el nombre.

/** Fotos disponibles, por id de catalogo_platos (supabase/migrations/20261107150300_catalogo_datos.sql). */
const CATALOG_SLUGS: Record<number, string> = {
  1: "ceviche-clasico",
  2: "ceviche-mixto",
  3: "ceviche-de-conchas-negras",
  4: "ceviche-carretillero",
  5: "tiradito-al-aji-amarillo",
  6: "leche-de-tigre",
  7: "causa-de-atun",
  8: "pulpo-al-olivo",
  9: "choros-a-la-chalaca",
  10: "conchas-a-la-parmesana",
  11: "chicharron-de-pescado",
  12: "chicharron-de-calamar",
  13: "chicharron-de-pota",
  14: "jalea-mixta-para-2",
  15: "arroz-con-mariscos",
  16: "arroz-chaufa-de-mariscos",
  17: "parihuela",
  18: "sudado-de-pescado",
  19: "chilcano-de-pescado",
  20: "pescado-a-lo-macho",
};

const SLUGS = new Set(Object.values(CATALOG_SLUGS));

/** "Jalea mixta (para 2)" → "jalea-mixta-para-2": sin tildes, minúsculas, guiones. */
export function dishSlug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("es")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .join("-");
}

/** Ruta de la foto del plato, o null si no hay: primero por su plato de catálogo, luego por su nombre. */
export function dishImage(dish: { name: string; source_key?: string | null }): string | null {
  const match = dish.source_key?.match(/^catalogo:(\d+)$/);
  const slug = (match && CATALOG_SLUGS[Number(match[1])]) || dishSlug(dish.name);
  return SLUGS.has(slug) ? `/platos/${slug}.webp` : null;
}

/** Hasta dos iniciales para el marcador sin foto, ignorando conectores ("Ceviche de conchas" → "CC"). */
export function dishInitials(name: string): string {
  const skip = new Set(["de", "del", "la", "las", "el", "los", "a", "al", "con", "y", "en", "para"]);
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const main = words.filter((w) => !skip.has(w.toLocaleLowerCase("es")));
  const chosen = (main.length ? main : words).slice(0, 2);
  return chosen.map((w) => w[0]!.toLocaleUpperCase("es")).join("") || "?";
}
