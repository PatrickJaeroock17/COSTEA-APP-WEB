import { describe, expect, it } from "vitest";
import { abcDifferences, abcSummary, isRelevantChange, signedMoney } from "../abc-view";
import { type AbcComparison, compareAbc } from "../costing/abc";
import { D } from "../costing/decimal";
import { scenario } from "../costing/__tests__/helpers";

describe("vista Tradicional vs ABC", () => {
  it("ordena por el tamaño del cambio, sin importar el signo", () => {
    const data = scenario("100");
    const [first] = data.lines;
    const dish = (id: number, minutes: string) => ({ ...first, id, productId: id, name: `Plato ${id}`, operations: [{ employeeId: 1, activity: "Cocción", minutes }] });
    data.lines = [dish(1, "40"), dish(2, "90"), dish(3, "20")];
    data.concepts = [{ id: "gas", name: "Gas", kind: "cif", amount: "1500", basis: "activity", activity: "Cocción", targets: [] }];
    // Tradicional: 5 por porción a cada uno; ABC: 4, 9 y 2.
    expect(abcDifferences(compareAbc(data)).map((d) => [d.name, d.difference])).toEqual([
      ["Plato 2", "4"],
      ["Plato 3", "-3"],
      ["Plato 1", "-1"],
    ]);
  });

  it("sin gastos por actividad no hay nada que resumir", () => {
    expect(abcSummary(compareAbc(scenario()))).toMatchObject({ compared: 0, relevant: [], more: 0, minor: 0 });
  });

  it("marca el signo y no muestra cambios por residuos de precisión", () => {
    expect(signedMoney("2", "PEN").startsWith("+")).toBe(true);
    expect(signedMoney("-2", "PEN")).toMatch(/[-−]/);
    expect(signedMoney("-0.0000001", "PEN")).toBe(signedMoney("0", "PEN"));
  });
});

// Comparación mínima: cada plato es [nombre, costo tradicional, diferencia].
function comparison(dishes: [string, string, string][]): AbcComparison {
  const rows = dishes.map(([name, traditional, difference], id) => ({
    id,
    name,
    unit: "porción",
    quantity: new D(1),
    traditional: new D(traditional),
    abc: new D(traditional).plus(difference),
    difference: new D(difference),
    percent: new D(difference).div(traditional),
  }));
  return { applies: true, rows } as unknown as AbcComparison;
}
const names = (list: { name: string }[]) => list.map((d) => d.name);

describe("cambios relevantes del resumen ABC", () => {
  it.each([
    ["0.50", "0.001", true],
    ["0.49", "0.001", false],
    ["-0.50", "-0.001", true],
    ["0.10", "0.02", true],
    ["0.10", "0.0199", false],
    ["-0.10", "-0.02", true],
    ["0", "0", false],
  ])("diferencia %s y proporción %s: relevante = %s", (difference, percent, expected) => {
    expect(isRelevantChange({ difference, percent })).toBe(expected);
  });

  it("una bajada grande cuenta y va primero", () => {
    const { relevant } = abcSummary(comparison([["Sube", "100", "1"], ["Baja", "100", "-8"]]));
    expect(names(relevant)).toEqual(["Baja", "Sube"]);
  });

  it("sin cambios relevantes no lista ninguno", () => {
    expect(abcSummary(comparison([["A", "100", "-0.23"], ["B", "100", "0.23"]]))).toMatchObject({ compared: 2, relevant: [], shown: [], more: 0, minor: 2 });
  });

  it("con uno relevante, el resto queda como menor", () => {
    const summary = abcSummary(comparison([["A", "100", "-0.23"], ["B", "100", "2.71"], ["C", "100", "0"]]));
    expect(names(summary.shown)).toEqual(["B"]);
    expect(summary).toMatchObject({ more: 0, minor: 2 });
  });

  it("muestra como máximo 5 y dice cuántos faltan", () => {
    const summary = abcSummary(comparison(["1", "2", "3", "4", "5", "6", "7"].map((n) => [`Plato ${n}`, "100", n])));
    expect(names(summary.shown)).toEqual(["Plato 7", "Plato 6", "Plato 5", "Plato 4", "Plato 3"]);
    expect(summary.relevant).toHaveLength(7);
    expect(summary.more).toBe(2);
  });

  it("desempata por nombre, venga en el orden que venga y sin importar el signo", () => {
    const dishes: [string, string, string][] = [["Chaufa", "100", "1"], ["Ají", "100", "-1"], ["Bistec", "100", "1"]];
    for (const input of [dishes, [...dishes].reverse()]) expect(names(abcSummary(comparison(input)).shown)).toEqual(["Ají", "Bistec", "Chaufa"]);
  });
});
