import { describe, expect, it } from "vitest";
import { PHOTO_MAX_BYTES, photoError, photoPath } from "../employee-photo";

describe("foto del trabajador", () => {
  it("arma la ruta que exigen los permisos del bucket", () => {
    expect(photoPath("2b1c5f0e-1111-4c2a-9a7e-000000000001", 42, 1764800000000)).toBe("2b1c5f0e-1111-4c2a-9a7e-000000000001/42-1764800000000.webp");
  });

  it("acepta WebP, JPG y PNG de hasta 1 MB", () => {
    expect(photoError({ type: "image/webp", size: 50_000 })).toBeNull();
    expect(photoError({ type: "image/jpeg", size: PHOTO_MAX_BYTES })).toBeNull();
    expect(photoError({ type: "image/png", size: 10 })).toBeNull();
  });

  it("rechaza otros formatos, archivos vacíos o de más de 1 MB", () => {
    expect(photoError({ type: "image/gif", size: 100 })).toMatch(/formato/);
    expect(photoError({ type: "image/heic", size: 100 })).toMatch(/formato/);
    expect(photoError({ type: "image/webp", size: PHOTO_MAX_BYTES + 1 })).toMatch(/1 MB/);
    expect(photoError({ type: "image/webp", size: 0 })).toMatch(/vacía/);
  });
});
