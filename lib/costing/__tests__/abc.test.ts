import { describe, expect, it } from "vitest";
import { abcReasons, compareAbc } from "../abc";
import { listActivities, normalizeActivity } from "../activities";
import { type PlanInput, calculatePlan } from "../costing";
import { eq, mapText, scenario } from "./helpers";

/** Dos platos de 100 porciones; solo difieren en los minutos de cocción por lote de 20. */
function twoDishes(): PlanInput {
  const data = scenario("100");
  const [first] = data.lines;
  data.lines = [
    { ...first, id: 1, productId: 1, name: "Chicharrón", operations: [{ employeeId: 1, activity: "Cocción", minutes: "60" }, { employeeId: 1, activity: "Lavado", minutes: "20" }] },
    { ...first, id: 2, productId: 2, name: "Ceviche", operations: [{ employeeId: 1, activity: " coccion ", minutes: "20" }, { employeeId: 1, activity: "Mise en place", minutes: "60" }] },
  ];
  data.concepts = [
    { id: "gas", name: "Gas", kind: "cif", amount: "800", basis: "activity", activity: "COCCIÓN", targets: [] },
    { id: "admin", name: "Gastos", kind: "admin", amount: "400", basis: "equivalent", targets: [] },
  ];
  return data;
}

describe("actividades", () => {
  it("ignora mayúsculas, tildes y espacios", () => {
    expect(normalizeActivity("  Cocción   lenta ")).toBe("coccion lenta");
  });

  it("lista sin repetidos y conserva la primera forma escrita", () => {
    expect(listActivities(["Lavado", "Cocción", "coccion", " lavado ", ""])).toEqual(["Cocción", "Lavado"]);
  });
});

describe("reparto por actividad (ABC)", () => {
  it("reparte según cantidad × minutos de la actividad", () => {
    const result = calculatePlan(twoDishes());
    expect(mapText(result.allocations[0].exact)).toEqual({ "1": "600", "2": "200" });
    expect(result.status).toBe("calculable");
  });

  it("respeta los platos destinatarios", () => {
    const data = twoDishes();
    data.concepts[0].targets = [2];
    expect(mapText(calculatePlan(data).allocations[0].exact)).toEqual({ "2": "800" });
  });

  it("sin minutos en la actividad, el importe queda sin base", () => {
    const data = twoDishes();
    data.concepts[0].activity = "Reparto";
    const result = calculatePlan(data);
    eq(result.totals.unassigned, "800");
    expect(result.status).toBe("sin_base_asignacion");
    expect(result.issues).toContain("Gas: importe positivo sin base de asignación.");
  });

  it("cuenta los minutos de quien cobra por porción", () => {
    const data = twoDishes();
    data.staff[0] = { ...data.staff[0], directBasis: "quantity", plannedUnits: "200" };
    // Solo se cobra una vez por porción, pero la segunda actividad sigue contando para el ABC.
    data.concepts[0].activity = "Mise en place";
    expect(mapText(calculatePlan(data).allocations[0].exact)).toEqual({ "1": "0", "2": "800" });
  });
});

describe("comparación Tradicional vs ABC", () => {
  it("da la diferencia por porción y no cambia el total repartido", () => {
    const comparison = compareAbc(twoDishes());
    expect(comparison.applies).toBe(true);
    eq(comparison.unassigned, "0");
    const [fried, ceviche] = comparison.rows;
    // Tradicional: 400 por plato; ABC: 600 y 200. Sobre 100 porciones, ±2 por porción.
    eq(fried.difference, "2");
    eq(ceviche.difference, "-2");
    eq(fried.percent, fried.difference!.div(fried.traditional!));
    eq(comparison.abc.totals.cif, comparison.traditional.totals.cif);
  });

  it("informa el importe por actividad sin asignar", () => {
    const data = twoDishes();
    data.concepts[0].activity = "Reparto";
    eq(compareAbc(data).unassigned, "800");
  });

  it("sin gastos por actividad no hay nada que comparar", () => {
    const comparison = compareAbc(scenario());
    expect(comparison.applies).toBe(false);
    eq(comparison.rows[0].difference, "0");
  });

  it("no modifica la entrada", () => {
    const data = twoDishes();
    compareAbc(data);
    expect(data.concepts[0].basis).toBe("activity");
  });
});

describe("por qué cambia un plato", () => {
  it("desglosa cada gasto por actividad y suma la diferencia del plato", () => {
    const comparison = compareAbc(twoDishes());
    const [gas, ...others] = abcReasons(comparison, 1);
    expect(others).toEqual([]);
    expect(gas.name).toBe("Gas");
    eq(gas.minutes, "3");
    eq(gas.share, "0.75");
    eq(gas.traditional, "4");
    eq(gas.abc, "6");
    eq(gas.difference, comparison.rows[0].difference!);
  });

  it("un plato que no usa la actividad deja de cargar ese gasto", () => {
    const data = twoDishes();
    data.concepts[0].activity = "Lavado";
    const [gas] = abcReasons(compareAbc(data), 2);
    eq(gas.minutes, "0");
    eq(gas.abc, "0");
    eq(gas.difference, "-4");
  });

  it("omite los gastos que no son del plato", () => {
    const data = twoDishes();
    data.concepts[0].targets = [2];
    expect(abcReasons(compareAbc(data), 1)).toEqual([]);
  });
});
