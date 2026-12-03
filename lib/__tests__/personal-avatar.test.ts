import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AVATAR_COLORS, OTHER_ROLE, ROLE_OPTIONS, avatarColor, avatarImage, avatarInitials, parseGender, roleAvatarKey, roleChoice } from "../personal-avatar";

describe("ilustración por cargo", () => {
  it.each([
    ["Administrador", "administrador"],
    ["Administradora", "administrador"],
    ["Cajera", "cajero"],
    ["Jefe de cocina y cevichero", "jefe-de-cocina"],
    ["Jefa de cocina", "jefe-de-cocina"],
    ["Cocinero de platos calientes", "cocinero"],
    ["Ayudante de cocina no registrada", "ayudante-de-cocina"],
    ["Mozo principal", "mozo"],
    ["Moza", "mozo"],
    ["Personal de almacén", "personal-de-almacen"],
    ["Lavado y limpieza", "personal-de-limpieza"],
  ])("%s → %s", (role, key) => {
    expect(roleAvatarKey(role)).toBe(key);
  });

  it("un cargo propio usa la genérica", () => {
    expect(roleAvatarKey("Bartender")).toBeNull();
    expect(avatarImage("Bartender", "mujer")).toBe("/personal/generico-mujer.webp");
  });

  it("usa la versión del género y nada si no tiene género", () => {
    expect(avatarImage("Moza", "mujer")).toBe("/personal/mozo-mujer.webp");
    expect(avatarImage("Cajero", "hombre")).toBe("/personal/cajero-hombre.webp");
    expect(avatarImage("Cajero", null)).toBeNull();
    expect(avatarImage("Cajero", "otro")).toBeNull();
  });

  it("cada cargo predeterminado tiene su ilustración en public/personal", () => {
    for (const o of ROLE_OPTIONS) {
      expect(roleAvatarKey(o.label), o.label).toBe(o.key);
      for (const g of ["hombre", "mujer"]) expect(existsSync(join(process.cwd(), "public", avatarImage(o.label, g)!)), `${o.key}-${g}`).toBe(true);
    }
    for (const g of ["hombre", "mujer"]) expect(existsSync(join(process.cwd(), "public", "personal", `generico-${g}.webp`))).toBe(true);
  });
});

describe("desplegable de cargo y género", () => {
  it("reconoce un cargo predeterminado o marca «Otro»", () => {
    expect(roleChoice("Cajero")).toBe("Cajero");
    expect(roleChoice("  personal de ALMACEN ")).toBe("Personal de almacén");
    expect(roleChoice("Moza")).toBe(OTHER_ROLE);
    expect(roleChoice("")).toBe("");
  });

  it("solo acepta hombre, mujer o vacío", () => {
    expect(parseGender("")).toEqual({ ok: true, gender: null });
    expect(parseGender("hombre")).toEqual({ ok: true, gender: "hombre" });
    expect(parseGender("mujer")).toEqual({ ok: true, gender: "mujer" });
    expect(parseGender("otro").ok).toBe(false);
  });
});

describe("iniciales del avatar", () => {
  it.each([
    ["Rosa Quispe Huamán", "RQ"],
    ["Luis", "L"],
    ["  maría   pérez ", "MP"],
    ["Ángel Ñique", "ÁÑ"],
    ["María del Carmen Ruiz", "MC"],
    ["", "?"],
  ])("%s → %s", (name, initials) => {
    expect(avatarInitials(name)).toBe(initials);
  });
});

describe("color del avatar", () => {
  it("es siempre el mismo para el mismo nombre", () => {
    expect(avatarColor("Rosa Quispe")).toBe(avatarColor("  ROSA   quispe "));
  });

  it("sale de la paleta de tokens y reparte colores entre nombres distintos", () => {
    const colors = ["Rosa Quispe", "Luis Torres", "Ana Flores", "Carlos Huamán", "Pedro Ramos", "Lucía Mendoza", "Jorge Salas", "Elena Ríos"].map(avatarColor);
    for (const c of colors) expect(AVATAR_COLORS).toContain(c);
    expect(new Set(colors).size).toBeGreaterThan(1);
  });
});
