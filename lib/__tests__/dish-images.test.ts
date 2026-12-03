import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { dishImage, dishInitials, dishSlug } from "../dish-images";

describe("imagen del plato", () => {
  it("convierte el nombre en slug", () => {
    expect(dishSlug("Jalea mixta (para 2)")).toBe("jalea-mixta-para-2");
    expect(dishSlug("Tiradito al ají amarillo")).toBe("tiradito-al-aji-amarillo");
    expect(dishSlug("  Chicharrón  de PESCADO ")).toBe("chicharron-de-pescado");
  });

  it("usa el plato de catálogo de origen aunque se haya renombrado", () => {
    expect(dishImage({ name: "Ceviche de la casa", source_key: "catalogo:1" })).toBe("/platos/ceviche-clasico.webp");
  });

  it("usa el nombre si el plato es propio", () => {
    expect(dishImage({ name: "Parihuela", source_key: null })).toBe("/platos/parihuela.webp");
    expect(dishImage({ name: "Ceviche Clásico" })).toBe("/platos/ceviche-clasico.webp");
  });

  it("devuelve null si no hay foto", () => {
    expect(dishImage({ name: "Lomo saltado", source_key: null })).toBeNull();
    expect(dishImage({ name: "Plato nuevo", source_key: "catalogo:999" })).toBeNull();
  });

  it("todas las fotos del catálogo existen en public/platos", () => {
    for (let id = 1; id <= 20; id++) {
      const src = dishImage({ name: "", source_key: `catalogo:${id}` });
      expect(src, `catalogo:${id}`).not.toBeNull();
      expect(existsSync(join(process.cwd(), "public", src!)), src!).toBe(true);
    }
  });
});

describe("iniciales del plato", () => {
  it.each([
    ["Ceviche de conchas negras", "CC"],
    ["Pulpo al olivo", "PO"],
    ["Parihuela", "P"],
    ["arroz con mariscos", "AM"],
    ["", "?"],
  ])("%s → %s", (name, initials) => {
    expect(dishInitials(name)).toBe(initials);
  });
});
