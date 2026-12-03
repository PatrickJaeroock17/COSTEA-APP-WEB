import { describe, expect, it } from "vitest";
import type { Movement } from "../costing/inventory";
import { monthlyWaste, wasteReason, wasteReference } from "../waste";

type M = Movement & { reference: string };
let id = 0;
const move = (kind: "in" | "out", movementOn: string, quantity: string, reference: string, unitCost = "0", materialId = 1): M => ({
  id: ++id, materialId, movementOn, kind, quantity, unitCost, reference,
});

describe("referencia de merma", () => {
  it("guarda y recupera el motivo", () => {
    expect(wasteReason({ kind: "out", reference: wasteReference("Derrame o caída", "abc") })).toBe("Derrame o caída");
  });
  it("no confunde otros movimientos", () => {
    expect(wasteReason({ kind: "out", reference: "Venta #1 · Ceviche" })).toBeNull();
    expect(wasteReason({ kind: "in", reference: "Merma · devuelta" })).toBeNull();
  });
});

describe("merma por mes", () => {
  it("suma por mes, insumo y motivo, valorada al promedio del kardex", () => {
    const months = monthlyWaste([
      move("in", "2026-10-01", "10", "Compra", "4"),
      move("out", "2026-10-05", "1", wasteReference("Vencido", "a")),
      move("out", "2026-10-20", "2", wasteReference("Vencido", "b")),
      move("out", "2026-10-21", "1", "Venta #1"),
      move("in", "2026-11-01", "6", "Compra", "6"),
      move("out", "2026-11-02", "2", wasteReference("Otro", "c")),
    ]);
    expect(months.map((m) => [m.month, m.value.toFixed(), m.pending])).toEqual([
      ["2026-11", "10", false],
      ["2026-10", "12", false],
    ]);
    expect(months[1].lines).toHaveLength(1);
    expect(months[1].lines[0].quantity.toFixed()).toBe("3");
  });

  it("ignora la merma anulada", () => {
    expect(monthlyWaste([{ ...move("out", "2026-10-05", "1", wasteReference("Otro", "d")), voided: true }])).toEqual([]);
  });

  it("sin stock suficiente deja el valor pendiente", () => {
    const [m] = monthlyWaste([move("out", "2026-10-05", "1", wasteReference("Otro", "e"))]);
    expect([m.value.toFixed(), m.pending]).toEqual(["0", true]);
  });
});
