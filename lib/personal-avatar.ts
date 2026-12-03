// Avatar de cada trabajador (sin fotos): ilustración según cargo y género, o iniciales si no hay género.
// Las ilustraciones están en public/personal/<cargo>-<hombre|mujer>.webp.

/** Cargos predeterminados del formulario: uno por ilustración. El cargo se guarda como texto libre. */
export const ROLE_OPTIONS = [
  { key: "administrador", label: "Administrador" },
  { key: "cajero", label: "Cajero" },
  { key: "jefe-de-cocina", label: "Jefe de cocina" },
  { key: "cocinero", label: "Cocinero" },
  { key: "ayudante-de-cocina", label: "Ayudante de cocina" },
  { key: "mozo", label: "Mozo" },
  { key: "personal-de-almacen", label: "Personal de almacén" },
  { key: "personal-de-limpieza", label: "Personal de limpieza" },
] as const;

export type RoleKey = (typeof ROLE_OPTIONS)[number]["key"];

/** Valor del desplegable para escribir un cargo propio. */
export const OTHER_ROLE = "otro";

export const GENDERS = [
  { value: "hombre", label: "Hombre" },
  { value: "mujer", label: "Mujer" },
] as const;

export type Gender = (typeof GENDERS)[number]["value"];

const words = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("es")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/** Opción del desplegable que corresponde a un cargo guardado, u OTHER_ROLE si es un cargo propio. */
export function roleChoice(role: string): string {
  const key = words(role).join(" ");
  if (!key) return "";
  return ROLE_OPTIONS.find((o) => words(o.label).join(" ") === key)?.label ?? OTHER_ROLE;
}

/** Palabras clave por ilustración; gana la primera regla que coincide (jefe de cocina antes que cocinero). */
const ROLE_RULES: { key: RoleKey; test: (w: Set<string>) => boolean }[] = [
  { key: "jefe-de-cocina", test: (w) => ((w.has("jefe") || w.has("jefa")) && w.has("cocina")) || w.has("chef") },
  { key: "ayudante-de-cocina", test: (w) => w.has("ayudante") },
  { key: "cocinero", test: (w) => ["cocinero", "cocinera", "cevichero", "cevichera"].some((x) => w.has(x)) },
  { key: "mozo", test: (w) => ["mozo", "moza", "mesero", "mesera"].some((x) => w.has(x)) },
  { key: "cajero", test: (w) => ["cajero", "cajera", "caja"].some((x) => w.has(x)) },
  { key: "administrador", test: (w) => ["administrador", "administradora", "administracion", "gerente"].some((x) => w.has(x)) },
  { key: "personal-de-almacen", test: (w) => ["almacen", "almacenero", "almacenera"].some((x) => w.has(x)) },
  { key: "personal-de-limpieza", test: (w) => ["limpieza", "lavado"].some((x) => w.has(x)) },
];

/** Ilustración que corresponde al cargo (por palabras clave), o null si no hay una: se usa la genérica. */
export function roleAvatarKey(role: string): RoleKey | null {
  const w = new Set(words(role));
  return ROLE_RULES.find((r) => r.test(w))?.key ?? null;
}

/** Ruta de la ilustración del trabajador; null si no tiene género (se muestran sus iniciales). */
export function avatarImage(role: string, gender: string | null | undefined): string | null {
  if (gender !== "hombre" && gender !== "mujer") return null;
  return `/personal/${roleAvatarKey(role) ?? "generico"}-${gender}.webp`;
}

/** Género del formulario: "" → null (sin indicar); "hombre" o "mujer"; cualquier otro valor es inválido. */
export function parseGender(value: string): { ok: true; gender: Gender | null } | { ok: false } {
  if (value === "") return { ok: true, gender: null };
  return value === "hombre" || value === "mujer" ? { ok: true, gender: value } : { ok: false };
}

/** Combinaciones de fondo y texto con los tokens de la app (clases completas para que Tailwind las genere). */
export const AVATAR_COLORS = [
  "bg-brand-100 text-brand-700",
  "bg-lime-300 text-heading",
  "bg-cream-200 text-heading",
  "bg-info-soft text-info-text",
  "bg-brand-800 text-white",
] as const;

const CONNECTORS = new Set(["de", "del", "la", "las", "los", "y"]);

/** Iniciales del nombre y del primer apellido, sin conectores: "Rosa Quispe Huamán" → "RQ"; "María del Carmen" → "MC". */
export function avatarInitials(name: string): string {
  const parts = name.split(/[^\p{L}\p{N}]+/u).filter((w) => w && !CONNECTORS.has(w.toLocaleLowerCase("es")));
  return (
    parts
      .slice(0, 2)
      .map((w) => w[0]!.toLocaleUpperCase("es"))
      .join("") || "?"
  );
}

/** Color fijo para un nombre: el mismo nombre siempre da el mismo color (sin importar mayúsculas ni espacios). */
export function avatarColor(name: string): (typeof AVATAR_COLORS)[number] {
  const key = name.trim().toLocaleLowerCase("es").replace(/\s+/g, " ");
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}
