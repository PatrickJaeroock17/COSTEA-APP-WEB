// Fotos del personal en Supabase Storage (bucket privado employee-photos; migración 20261203180000_employee_photos.sql).

export const PHOTO_BUCKET = "employee-photos";

/** Límite del bucket: 1 MB. La app achica la foto a PHOTO_SIZE px en WebP antes de enviarla. */
export const PHOTO_MAX_BYTES = 1024 * 1024;
export const PHOTO_SIZE = 512;
export const PHOTO_TYPES = ["image/webp", "image/jpeg", "image/png"] as const;

/** Vigencia de los enlaces firmados para mostrar las fotos (segundos). */
export const PHOTO_URL_TTL = 60 * 60;

/** Ruta exigida por los permisos del bucket: <restaurant_id>/<employee_id>-<marca de tiempo>.webp. */
export function photoPath(restaurantId: string, employeeId: number, timestamp: number): string {
  return `${restaurantId}/${employeeId}-${timestamp}.webp`;
}

/** Error para mostrar si el archivo no sirve como foto; null si está bien. */
export function photoError(file: { type: string; size: number }): string | null {
  if (!(PHOTO_TYPES as readonly string[]).includes(file.type)) return "Usa una foto en formato JPG, PNG o WebP.";
  if (file.size > PHOTO_MAX_BYTES) return "La foto pesa más de 1 MB.";
  if (file.size === 0) return "La foto está vacía.";
  return null;
}
