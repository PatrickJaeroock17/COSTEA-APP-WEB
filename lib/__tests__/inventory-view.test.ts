// Casos de recipe_requirements, simulated_recipe_outputs y stock_alert (services/inventory_sources.py, routes/inventory.py).
import { describe, expect, it } from "vitest";
import { D } from "../costing/decimal";
import { filterStock, isLowStock, recipeRequirements, simulateOutput } from "../inventory-view";

describe("demanda de la carta", () => {
  it("suma un lote de cada plato por insumo, con la merma", () => {
    const req = recipeRequirements([
      { dish: "Ceviche", lines: [{ materialId: 1, quantity: "180", factor: "0.001", mode: "loss", rate: "0.1" }] },
      { dish: "Tiradito", lines: [{ materialId: 1, quantity: "200", factor: "0.001", mode: "gross", rate: "0" }] },
    ]);
    expect(req.get("1")?.quantity.toFixed()).toBe("0.4");
    expect(req.get("1")?.dishes).toEqual(["Ceviche", "Tiradito"]);
  });
});

describe("salida simulada", () => {
  it("valora al promedio vigente y proyecta el saldo", () => {
    const s = simulateOutput({ quantity: new D(30), value: new D(2360) }, new D("4.5"));
    expect(s.cost?.toFixed()).toBe(new D(2360).div(30).times("4.5").toFixed());
    expect(s.projectedQuantity.toFixed()).toBe("25.5");
    expect(s.missing.toFixed()).toBe("0");
  });

  it("indica cuánto falta para un lote", () => {
    const s = simulateOutput({ quantity: new D(1), value: new D(10) }, new D(3));
    expect(s.missing.toFixed()).toBe("2");
    expect(s.cost).toBeNull();
    expect(s.projectedQuantity.toFixed()).toBe("-2");
  });

  it("sin kardex o con valoración pendiente no inventa costos", () => {
    expect(simulateOutput(null, new D(1)).cost).toBeNull();
    expect(simulateOutput({ quantity: new D(5), value: null }, new D(1)).cost).toBeNull();
  });
});

describe("alerta de stock bajo contra el mínimo", () => {
  it.each([
    ["debajo del mínimo", "4.999", "5", true],
    ["justo en el mínimo", "5", "5", false],
    ["por encima", "6", "5", false],
    ["mínimo en 0", "0", "0", false],
    ["mínimo en 0 con saldo negativo", "-1", "0", false],
  ])("%s", (_case, quantity, minimum, low) => {
    expect(isLowStock(new D(quantity), minimum)).toBe(low);
  });

  it("sin movimientos cuenta como existencia 0", () => {
    expect(isLowStock(null, "1")).toBe(true);
    expect(isLowStock(null, "0")).toBe(false);
  });
});

describe("filtros de existencias", () => {
  const rows = [
    { id: 1, active: true, quantity: new D(5), low: false },
    { id: 2, active: true, quantity: null, low: true },
    { id: 3, active: false, quantity: null, low: false },
    { id: 4, active: false, quantity: new D(1), low: false },
  ];
  const ids = (materialId: number | null, lowOnly = false) => filterStock(rows, { materialId, lowOnly }).map((r) => r.id);

  it("sin filtros oculta los archivados sin movimientos", () => expect(ids(null)).toEqual([1, 2, 4]));
  it("deja solo el insumo elegido", () => expect(ids(1)).toEqual([1]));
  it("combina insumo y solo stock bajo", () => {
    expect(ids(null, true)).toEqual([2]);
    expect(ids(2, true)).toEqual([2]);
    expect(ids(1, true)).toEqual([]);
  });
  it("un insumo que no está en la lista no devuelve nada", () => expect(ids(99)).toEqual([]));
});
