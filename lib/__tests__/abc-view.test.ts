import { describe, expect, it } from "vitest";
import { abcDifferences, signedMoney } from "../abc-view";
import { compareAbc } from "../costing/abc";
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

  it("marca el signo y no muestra cambios por residuos de precisión", () => {
    expect(signedMoney("2", "PEN").startsWith("+")).toBe(true);
    expect(signedMoney("-2", "PEN")).toMatch(/[-−]/);
    expect(signedMoney("-0.0000001", "PEN")).toBe(signedMoney("0", "PEN"));
  });
});
