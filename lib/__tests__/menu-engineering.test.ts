import { describe, expect, it } from "vitest";
import { scenario } from "@/lib/costing/__tests__/helpers";
import { calculatePlan } from "@/lib/costing/costing";
import { D } from "@/lib/costing/decimal";
import { type MenuInput, type MenuSortKey, menuEngineering, niceAxis, sortDishes } from "@/lib/menu-engineering";

/** Plato con sus porciones, precio neto y materiales por porción. */
const dish = (name: string, quantity: string, net: string | null, cmp = "10"): MenuInput => ({
  id: name,
  name,
  unit: "porción",
  quantity: new D(quantity),
  cmp: new D(cmp),
  price: net === null ? null : { net: new D(net), margin: new D("0.2") },
});

const quadrants = (rows: MenuInput[]) => Object.fromEntries(menuEngineering(rows).dishes.map((d) => [d.name, d.quadrant]));

describe("ingeniería de menú", () => {
  // Total 100, corte 17.5 %. Margen ponderado: (40×20 + 40×5 + 10×20 + 10×5) / 100 = 12.5
  const four = [dish("A", "40", "30"), dish("B", "40", "15"), dish("C", "10", "30"), dish("D", "10", "15")];

  it("clasifica cuatro platos, uno por cuadrante", () => {
    const m = menuEngineering(four);
    expect(m.status).toBe("ok");
    expect(quadrants(four)).toEqual({ A: "star", B: "horse", C: "puzzle", D: "dog" });
    expect(m.popularity).toBe("0.175");
    expect(m.average).toBe("12.5");
    expect(m.dishes.map((d) => d.mix)).toEqual(["0.4", "0.4", "0.1", "0.1"]);
  });

  it("estima el impacto solo en caballos y perros: porciones × 1", () => {
    expect(menuEngineering(four).dishes.map((d) => d.impact)).toEqual([null, "40", null, "10"]);
  });

  it("regla del 70 %: justo en el corte es popular; por debajo, no", () => {
    const at = (q: string) => quadrants([dish("X", q, "30"), ...["1", "2", "3"].map((n) => dish(n, "27.5", "30"))]).X;
    expect(at("17.5")).toBe("star"); // 17.5 de 100
    expect(at("17.4999")).toBe("puzzle");
  });

  it("empatar con el margen promedio cuenta como alto, también con decimales periódicos", () => {
    const net = new D("20").div("1.18").toFixed();
    const cmp = new D("10").div(3).toFixed();
    const same = ["7", "11", "13", "17"].map((q, i) => dish(`P${i}`, q, net, cmp));
    expect(Object.values(quadrants(same)).every((q) => q === "star" || q === "puzzle")).toBe(true);
  });

  it("el promedio es ponderado por porciones, no simple", () => {
    // Márgenes 9, 6, 6 y 15: el simple es 9 (A sería alto); el ponderado, 10.8 (A es bajo).
    const rows = [dish("A", "40", "19"), dish("B", "10", "16"), dish("C", "10", "16"), dish("D", "40", "25")];
    expect(menuEngineering(rows).average).toBe("10.8");
    expect(quadrants(rows).A).toBe("horse");
  });

  it("excluye y avisa los platos sin porciones o sin precio", () => {
    const m = menuEngineering([...four, dish("Vacío", "0", "30"), dish("Sin precio", "50", null)]);
    expect(m.withoutPortions).toEqual(["Vacío"]);
    expect(m.withoutPrice).toEqual(["Sin precio"]);
    expect(m.dishes).toHaveLength(4);
    expect(m.popularity).toBe("0.175");
  });

  it("margen negativo es perro aunque sea popular", () => {
    const d = menuEngineering([...four, dish("Pierde", "60", "8")]).dishes.find((x) => x.name === "Pierde");
    expect(d).toMatchObject({ quadrant: "dog", negative: true, impact: "60" });
  });

  it("marca «cerca del límite» a menos de 0.50 del margen promedio, sin incluir el 0.50 exacto", () => {
    // Como los choros de D'Vale: margen 17.16 contra un promedio de 17.39.
    const choros = menuEngineering([dish("Choros", "25", "27.16"), dish("B", "25", "37.39"), dish("C", "25", "17.39"), dish("D", "25", "27.62")]);
    expect(choros.average).toBe("17.39");
    expect(choros.dishes.filter((d) => d.nearLimit).map((d) => d.name)).toEqual(["Choros", "D"]);
    // Márgenes 12 y 13 contra 12.5: justo a 0.50, ya no es cerca.
    const exact = menuEngineering([dish("A", "25", "22"), dish("B", "25", "23"), dish("C", "25", "22"), dish("D", "25", "23")]);
    expect(exact.average).toBe("12.5");
    expect(exact.dishes.some((d) => d.nearLimit)).toBe(false);
  });

  it("marca «cerca del límite» a menos de 0.5 puntos del corte de popularidad", () => {
    // Corte 17.5 %; márgenes 20 y 5, lejos de su promedio.
    const near = (q: string) => {
      const rest = new D("100").minus(q).div(3).toFixed();
      return menuEngineering([dish("X", q, "40"), ...["1", "2", "3"].map((n) => dish(n, rest, "15"))]).dishes.find((d) => d.name === "X")!.nearLimit;
    };
    expect(near("17.9")).toBe(true);
    expect(near("17.1")).toBe(true);
    expect(near("18.1")).toBe(false);
  });

  it("menos de cuatro platos evaluables: sin matriz", () => {
    expect(menuEngineering([...four.slice(0, 3), dish("Vacío", "0", "30")])).toMatchObject({ status: "few", dishes: [], average: null });
  });

  it("total cero o sin platos: vacío", () => {
    expect(menuEngineering(four.map((r) => ({ ...r, quantity: new D("0") }))).status).toBe("empty");
    expect(menuEngineering([]).status).toBe("empty");
  });

  it("avisa si los platos no comparten unidad", () => {
    expect(menuEngineering(four).mixedUnits).toBe(false);
    expect(menuEngineering([...four, { ...dish("L", "5", "30"), unit: "L" }]).mixedUnits).toBe(true);
  });

  it("usa el resultado del motor tal cual", () => {
    const row = calculatePlan(scenario()).rows[0];
    expect(menuEngineering([1, 2, 3, 4].map((id) => ({ ...row, id }))).dishes[0]).toMatchObject({
      net: row.price!.net.toFixed(),
      contribution: row.price!.net.minus(row.cmp).toFixed(),
      fullMargin: row.price!.margin!.toFixed(),
    });
  });

  it("ordena por columna y deja al final los platos sin impacto", () => {
    const { dishes } = menuEngineering(four);
    const names = (key: MenuSortKey, desc: boolean) => sortDishes(dishes, { key, desc }).map((d) => d.name).join("");
    expect(names("contribution", true)).toBe("ACBD");
    expect(names("impact", true)).toBe("BDAC");
    expect(names("impact", false)).toBe("DBAC");
    expect(names("quadrant", false)).toBe("ABCD");
  });

  it("el eje deja aire y usa pasos redondos", () => {
    const { domain, ticks } = niceAxis([11, 24]);
    expect(domain[0]).toBeLessThan(11);
    expect(domain[1]).toBeGreaterThan(24);
    expect(ticks).toEqual([10, 15, 20, 25]);
    expect(niceAxis([3, 12], { fromZero: true }).domain[0]).toBe(0);
  });
});
