import { describe, expect, it } from "vitest";
import { calculatePlan } from "@/lib/costing/costing";
import { D } from "@/lib/costing/decimal";
import { scenario } from "@/lib/costing/__tests__/helpers";
import { monthKey, reportAlerts, reportTab } from "@/lib/report-summary";

describe("pestañas de Reportes", () => {
  it("acepta solo pestañas conocidas", () => {
    expect(reportTab("platos")).toBe("platos");
    expect(reportTab("ventas")).toBe("ventas");
    expect(reportTab("otra")).toBe("resumen");
    expect(reportTab(undefined)).toBe("resumen");
  });

  it("clave de mes con dos dígitos", () => {
    expect(monthKey({ year: 2026, month: 3 })).toBe("2026-03");
    expect(monthKey({ year: 2026, month: 12 })).toBe("2026-12");
  });
});

describe("alertas del Resumen (caso GUIA_RAPIDA)", () => {
  it("la MOD no absorbida del caso sale como aviso con su importe", () => {
    const alerts = reportAlerts(calculatePlan(scenario()), "PEN");
    expect(alerts.map((a) => a.tone)).toEqual(["warn"]);
    expect(alerts[0].title).toContain("400.00");
    expect(alerts[0].tab).toBe("personal");
  });

  it("sin problemas queda una sola alerta «en orden»", () => {
    const result = calculatePlan(scenario());
    result.totals.idle = new D(0);
    expect(reportAlerts(result, "PEN")).toEqual([expect.objectContaining({ tone: "ok", title: "Todo en orden" })]);
  });

  it("margen negativo, sobrecarga y falta de precio, de lo más grave a lo menos", () => {
    const result = calculatePlan(scenario());
    const base = result.rows[0];
    result.rows = [
      { ...base, name: "Ceviche", price: { ...base.price!, margin: new D("-0.1") } },
      { ...base, name: "Chicharrón", price: null },
    ];
    result.staff = [{ ...result.staff[0], name: "Ana", excess: new D(30) }];
    const alerts = reportAlerts(result, "PEN");
    expect(alerts.map((a) => [a.tone, a.tab])).toEqual([
      ["danger", "platos"],
      ["danger", "personal"],
      ["warn", "platos"],
      ["warn", "personal"],
    ]);
    expect(alerts[0].text).toContain("Ceviche");
    expect(alerts[1].text).toContain("Ana");
    expect(alerts[2].text).toContain("Chicharrón");
  });

  it("la merma del mes es informativa y también avisa si hay valores pendientes", () => {
    const result = calculatePlan(scenario());
    result.totals.idle = new D(0);
    const [merma] = reportAlerts(result, "PEN", { label: "dic 2026", value: new D("12.5"), pending: false });
    expect(merma).toMatchObject({ tone: "info", tab: "ventas" });
    expect(merma.title).toContain("12.50");
    expect(reportAlerts(result, "PEN", { label: "dic 2026", value: new D(0), pending: false })[0].tone).toBe("ok");
    expect(reportAlerts(result, "PEN", { label: "dic 2026", value: new D(0), pending: true })[0].tone).toBe("info");
  });

  it("más de tres nombres se resumen", () => {
    const result = calculatePlan(scenario());
    const base = result.rows[0];
    result.rows = ["A", "B", "C", "D", "E"].map((name) => ({ ...base, name, price: null }));
    const unpriced = reportAlerts(result, "PEN").find((a) => a.title.includes("sin precio"))!;
    expect(unpriced.title).toBe("5 platos sin precio");
    expect(unpriced.text).toContain("A, B, C y 2 más");
  });
});

describe("aviso del costeo ABC", () => {
  const dish = (name: string, difference: string) => ({ id: name, name, traditional: "10", abc: "10", difference, percent: null });

  it("nombra los platos que cambian y lleva a Platos", () => {
    const result = calculatePlan(scenario());
    result.totals.idle = new D(0);
    const alerts = reportAlerts(result, "PEN", null, [dish("Ceviche", "2.71"), dish("Chaufa", "-1")]);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ tone: "info", tab: "platos", title: "Con ABC cambia el costo de 2 platos" });
    expect(alerts[0].text).toContain("Ceviche (+");
    expect(alerts[0].text).toContain("Chaufa (");
  });

  it("sin cambios relevantes no avisa", () => {
    const result = calculatePlan(scenario());
    result.totals.idle = new D(0);
    expect(reportAlerts(result, "PEN", null, [])[0].tone).toBe("ok");
  });
});
