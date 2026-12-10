// Actividades del costeo ABC. Se escriben a mano en cada receta, así que se comparan normalizadas.

/** «  Cocción » y «coccion» son la misma actividad. */
export const normalizeActivity = (name: string) =>
  name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("es")
    .split(/\s+/)
    .filter(Boolean)
    .join(" ");

/** Actividades distintas en orden alfabético; se conserva la primera forma escrita de cada una. */
export function listActivities(names: string[]): string[] {
  const found = new Map<string, string>();
  for (const name of names) {
    const key = normalizeActivity(name);
    if (key && !found.has(key)) found.set(key, name.trim().replace(/\s+/g, " "));
  }
  return [...found.values()].sort((a, b) => a.localeCompare(b, "es"));
}
