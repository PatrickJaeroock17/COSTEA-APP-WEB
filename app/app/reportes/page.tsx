import Link from "next/link";
import { Suspense } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Columns3,
  Info,
  LayoutDashboard,
  Receipt,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { CreateRestaurant } from "@/components/app/create-restaurant";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { PlanStatusBox } from "@/components/app/costos/status";
import { MenuEngineering } from "@/components/app/reportes/menu-engineering";
import { PrintButton } from "@/components/app/reportes/print-button";
import { AbcChart, BudgetChart, CapacityChart, CostCompositionChart, CostPerPortionChart, MarginChart } from "@/components/app/reportes/report-charts";
import { ReportTabs } from "@/components/app/reportes/report-tabs";
import { WasteCard, WasteReport, monthLabel } from "@/components/app/reportes/waste-report";
import { menuEngineering } from "@/lib/menu-engineering";
import { buildReportCharts } from "@/lib/report-charts";
import { type ReportAlert, type ReportTab, monthKey, reportAlerts } from "@/lib/report-summary";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableEmpty, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getAppContext } from "@/lib/auth";
import { abcDifferences, abcSummary } from "@/lib/abc-view";
import { compareAbc } from "@/lib/costing/abc";
import { D, type Dec } from "@/lib/costing/decimal";
import { type BudgetSnapshot, getBudget } from "@/lib/data/budgets";
import { evaluatePlan, getMonthPlanEvaluation, getPlans } from "@/lib/data/plan";
import { getMonthlyResults } from "@/lib/data/sales";
import { getWasteReport } from "@/lib/data/waste";
import { BASES } from "@/lib/expenses";
import { formatDate, formatMoney, formatQty } from "@/lib/format";
import { limaToday } from "@/lib/materials";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { dishImage } from "@/lib/dish-images";
import { igvLabel } from "@/lib/restaurants";

export const metadata = { title: "costea — Reportes" };

type Props = { searchParams: Promise<{ plan?: string }> };

export default function ReportesPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-6xl" data-report>
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-3xl bg-white" aria-busy="true" aria-label="Cargando" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const pct = (d: Dec | string | null | undefined) => (d ? `${new D(d).times(100).toFixed(1)} %` : "—");
const BASIS_LABEL = Object.fromEntries(BASES.map((b) => [b.value, b.label]));

const TABS: { key: ReportTab; label: string; icon: React.ReactNode }[] = [
  { key: "resumen", label: "Resumen", icon: <LayoutDashboard aria-hidden /> },
  { key: "platos", label: "Platos", icon: <UtensilsCrossed aria-hidden /> },
  { key: "personal", label: "Personal y gastos", icon: <Users aria-hidden /> },
  { key: "ventas", label: "Ventas y merma", icon: <ShoppingCart aria-hidden /> },
];
const TAB_LABEL = Object.fromEntries(TABS.map((t) => [t.key, t.label])) as Record<ReportTab, string>;

function Section({ print, title, text, className, children }: { print: string; title: string; text?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <Card className={cn("mt-6 min-w-0", className)} data-print={print}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {text && <CardDescription>{text}</CardDescription>}
      </CardHeader>
      {children}
    </Card>
  );
}

/** Desplegable de detalle: cerrado en pantalla, abierto al imprimir (lo abre el botón Imprimir). */
function Fold({ label, note, children }: { label: string; note?: React.ReactNode; children: React.ReactNode }) {
  return (
    <details className="group rounded-2xl bg-surface p-4 open:bg-white open:ring-1 open:ring-line">
      <summary className="cursor-pointer list-none font-bold text-heading">
        {label} {note && <span className="font-normal text-muted-foreground">· {note}</span>}
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

const ALERT_STYLE: Record<ReportAlert["tone"], { icon: typeof Info; box: string }> = {
  danger: { icon: AlertTriangle, box: "bg-danger-soft text-danger-text" },
  warn: { icon: AlertTriangle, box: "bg-warning-soft text-warning-text" },
  info: { icon: Info, box: "bg-info-soft text-info-text" },
  ok: { icon: CheckCircle2, box: "bg-success-soft text-success-text" },
};

function Alerts({ alerts, href }: { alerts: ReportAlert[]; href: (tab: ReportTab) => string }) {
  return (
    <Section print="alertas" title="Lo que hay que mirar" text="Avisos del mes, de lo más urgente a lo informativo.">
      <CardContent>
        <ul className="grid gap-3 md:grid-cols-2 print:grid-cols-2">
          {alerts.map((a) => {
            const { icon: Icon, box } = ALERT_STYLE[a.tone];
            return (
              <li key={a.title} className="flex items-start gap-3 rounded-2xl border border-line p-3 text-sm break-inside-avoid">
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", box)}>
                  <Icon className="size-4.5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-heading">{a.title}</p>
                  <p className="mt-0.5 text-muted-foreground">{a.text}</p>
                  {a.tone !== "ok" && (
                    <Link href={href(a.tab)} scroll={false} className="mt-1 inline-flex min-h-8 items-center text-xs font-bold text-brand-600 hover:underline print:hidden">
                      Ver en {TAB_LABEL[a.tab]}
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Section>
  );
}

async function Content({ searchParams }: Props) {
  const [sp, ctx] = await Promise.all([searchParams, getAppContext()]);
  if (!ctx.restaurant) return <CreateRestaurant name={ctx.user.name.split(" ")[0]} />;
  const r = ctx.restaurant;
  const period = ctx.period;
  const cur = r.currency;
  const header = (
    <PageHeader icon={BarChart3} title="Reportes" text="Resumen del mes y, por pestañas, el detalle de platos, personal y gastos, ventas y merma.">
      <PrintButton />
    </PageHeader>
  );
  const waste = (
    <Suspense fallback={null}>
      <WasteReport />
    </Suspense>
  );
  if (!period) return <>{header}<div className="mt-6"><EmptyState title="Agrega un mes de trabajo" text="Créalo en Configuración." /></div>{waste}</>;

  // Mismo plan que Costo y precio (activo o el más reciente); se puede elegir otro escenario del mes.
  const plans = await getPlans(r.id, period.id);
  const chosen = plans.find((p) => p.id === Number(sp.plan));
  const evaluation = chosen ? await evaluatePlan(r.id, chosen, { name: r.name, currency: cur }) : await getMonthPlanEvaluation(r.id, period.id, r.name, cur);
  if (!evaluation) {
    return (
      <>
        {header}
        <div className="mt-6">
          <EmptyState title={`Sin plan en ${period.label}`} text="Crea el plan del mes en Costo y precio o en Plan de producción para ver el reporte.">
            <Link href="/app/plan" className={buttonVariants({ size: "lg" })}>
              Ir a Plan de producción
            </Link>
          </EmptyState>
        </div>
        {waste}
      </>
    );
  }
  const { plan, result, fingerprint } = evaluation;
  const t = result.totals;
  const abc = compareAbc(evaluation.input);
  const fresh = plan.calculation_hash === fingerprint;
  const ok = result.status === "calculable";
  const rowName = new Map(result.rows.map((x) => [String(x.id), x.name]));

  // Real vs presupuesto: último presupuesto publicado del plan frente a las ventas registradas del mes.
  const supabase = await createClient();
  const [{ data: lastBudget }, actual, wasteMonths, { data: products }] = await Promise.all([
    supabase.from("budgets").select("id").eq("plan_id", plan.id).order("number", { ascending: false }).limit(1).maybeSingle(),
    getMonthlyResults(r.id, period, r.igvRate),
    getWasteReport(r.id),
    // Solo para ubicar la foto de cada plato, igual que en Platos y recetas.
    supabase.from("products").select("id, name, source_key").eq("restaurant_id", r.id).in("id", evaluation.lines.map((l) => l.product_id)),
  ]);
  const productOf = new Map((products ?? []).map((p) => [p.id, p]));
  const dishImages = Object.fromEntries(evaluation.lines.map((l) => [String(l.id), dishImage(productOf.get(l.product_id) ?? { name: l.productName })]));
  const budget = lastBudget ? await getBudget(r.id, lastBudget.id) : null;
  const snap: BudgetSnapshot | null = budget?.snapshot ?? null;
  const charts = buildReportCharts(result, actual, snap, budget?.number ?? null, cur);

  const month = monthKey(period);
  const monthWaste = wasteMonths.find((m) => m.month === month);
  const alerts = reportAlerts(
    result,
    cur,
    monthWaste ? { label: monthLabel(month), value: monthWaste.value, pending: monthWaste.pending } : null,
    abcSummary(abc).relevant,
  );
  const tabHref = (tab: ReportTab) => {
    const q = new URLSearchParams();
    if (chosen) q.set("plan", String(chosen.id));
    if (tab !== "resumen") q.set("tab", tab);
    return q.size ? `/app/reportes?${q}` : "/app/reportes";
  };

  const kpis = (
    <div data-print="resumen" className="cascade mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4">
      {(
        [
          { k: "Ventas netas estimadas", v: formatMoney(t.sales, cur), n: `Sin IGV · ${result.rows.length} ${result.rows.length === 1 ? "plato" : "platos"} en el plan`, icon: Wallet },
          { k: "Costos del periodo", v: formatMoney(t.costs, cur), n: `${formatMoney(t.completeAssigned, cur)} asignado a platos`, icon: Receipt },
          {
            k: "Resultado antes de impuesto a la renta",
            v: ok ? formatMoney(t.profit, cur) : "Pendiente",
            n: ok ? `Margen ${pct(t.margin)} sobre ventas netas` : "Completa el plan para ver el resultado",
            icon: ok && t.profit?.isNegative() ? TrendingDown : TrendingUp,
            tone: !ok ? "pending" : t.profit?.isNegative() ? "loss" : "gain",
          },
          { k: "Mano de obra no absorbida", v: formatMoney(t.idle, cur), n: `De ${formatMoney(t.modAvailable, cur)} de MOD disponible`, icon: Clock, tone: t.idle.gt(0) ? "warn" : undefined },
        ] as { k: string; v: string; n: string; icon: typeof Wallet; tone?: "gain" | "loss" | "pending" | "warn" }[]
      ).map(({ k, v, n, icon: Icon, tone }) => (
        <Card key={k} size="sm" className={cn("break-inside-avoid", tone === "gain" && "border-brand-200", tone === "loss" && "border-danger/40")}>
          <CardContent>
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-semibold text-muted-foreground">{k}</p>
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-xl",
                  tone === "loss" ? "bg-danger-soft text-danger-text" : tone === "warn" ? "bg-warning-soft text-warning-text" : "bg-brand-50 text-brand-600",
                )}
              >
                <Icon className="size-4.5" aria-hidden />
              </span>
            </div>
            <p
              className={cn(
                "mt-1 font-brand text-3xl font-extrabold tracking-tight tabular-nums",
                tone === "loss" ? "text-danger-text" : tone === "pending" ? "text-muted-foreground" : "text-heading",
              )}
            >
              {v}
            </p>
            <p className={cn("mt-1.5 text-xs", tone === "gain" ? "font-semibold text-success-text" : tone === "warn" ? "text-warning-text" : "text-muted-foreground")}>{n}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  // ── Resumen: cifras, avisos, dos gráficos y, plegada, la conciliación. ──
  const resumen = (
    <>
      {kpis}
      <Alerts alerts={alerts} href={tabHref} />
      <div className="grid gap-6 lg:grid-cols-2 print:block">
        <Section print="grafico-composicion" title="¿En qué se va el dinero?" text="Composición de los costos del periodo: materiales, MOD asignada, CIF, gastos y MOD no absorbida.">
          <CardContent className="min-w-0">
            <CostCompositionChart parts={charts.composition.parts} total={charts.composition.total} currency={cur} />
          </CardContent>
        </Section>
        <Section print="grafico-margen" title="Margen por plato" text="Resultado sobre la venta neta de cada porción.">
          <CardContent className="min-w-0">
            <MarginChart data={charts.margins} withoutPrice={charts.withoutPrice} breakeven={charts.breakeven} currency={cur} periodLabel={period.label} />
          </CardContent>
        </Section>
      </div>
      <Section print="conciliacion" title="Conciliación del periodo" text="Utilidad = ventas sin IGV − materiales − MOD disponible − CIF − gastos. La MOD ociosa es costo del periodo; la nómina no se resta dos veces.">
        <CardContent>
          <Fold label="¿De dónde sale el resultado?" note="ver el cálculo">
            <Table>
              <TableBody>
                {(
                  [
                    ["Materiales totales", t.cmp],
                    ["MOD disponible total", t.modAvailable],
                    ["MOD asignada (incluida en la disponible)", t.modAssigned],
                    ["CIF totales", t.cif],
                    ["Gastos financieros (incluidos en los gastos)", t.finance],
                    ["Gastos totales", t.expenses],
                    ["Costo completo asignado a platos", t.completeAssigned],
                    ["MOD no absorbida", t.idle],
                    ["CIF y gastos sin asignar", t.unassigned],
                    ["Asignado + no absorbido + sin asignar", t.bridge],
                    ["Costos del periodo", t.costs],
                    ["Ventas netas", t.sales],
                  ] as [string, Dec][]
                ).map(([k, v]) => (
                  <TableRow key={k}>
                    <TableCell>{k}</TableCell>
                    <TableCell numeric>{formatMoney(v, cur)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell>Resultado antes de impuesto a la renta · margen {ok ? pct(t.margin) : "—"}</TableCell>
                  <TableCell numeric className="text-heading">
                    {ok ? formatMoney(t.profit, cur) : "Pendiente"}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </Fold>
        </CardContent>
      </Section>
    </>
  );

  // ── Platos: gráfico de costo, cuadro corto (con todas las columnas a pedido), origen e insumos. ──
  // Las columnas extra se muestran con la casilla del cuadro (solo CSS) y siempre en papel.
  const extra = "hidden group-has-[:checked]/costos:table-cell print:table-cell";
  const platos = (
    <>
      <Section print="menu" title="Ingeniería de menú" text="Qué platos se venden, cuáles dejan más y qué hacer con cada uno.">
        <CardContent className="min-w-0">
          <MenuEngineering key={plan.id} data={menuEngineering(result.rows)} images={dishImages} currency={cur} />
        </CardContent>
      </Section>

      <Section
        print="grafico-costo"
        title="Costo por porción y precio neto"
        text="Capas del costo completo por porción; la marca oscura es el precio neto sin IGV. El espacio entre ambos es el margen."
      >
        <CardContent className="min-w-0">
          {charts.costPerPortion.length ? (
            <CostPerPortionChart data={charts.costPerPortion} currency={cur} />
          ) : (
            <p className="text-sm text-muted-foreground">Aún no hay platos con costo calculado.</p>
          )}
        </CardContent>
      </Section>

      {abc.applies && (
        <Section print="abc" title="Platos que más cambian con ABC" text="Diferencia del costo total por porción entre repartir por actividad y hacerlo por unidades equivalentes.">
          <CardContent className="min-w-0 space-y-3">
            {!abc.unassigned.isZero() && (
              <p className="text-sm font-semibold text-warning-text">{formatMoney(abc.unassigned, cur)} por actividad no llega a ningún plato: la comparación está incompleta.</p>
            )}
            <AbcChart data={abcDifferences(abc)} currency={cur} />
          </CardContent>
        </Section>
      )}

      <Card className="group/costos mt-6 min-w-0" data-print="costos">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle>Cuadro de costos y precios</CardTitle>
              <CardDescription className="mt-1.5">Por porción; CIF y gastos como totales asignados en el mes. Precios redondeados a céntimos; las sumas usan precisión completa.</CardDescription>
            </div>
            <label className={cn(buttonVariants({ variant: "outline" }), "cursor-pointer has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 print:hidden")}>
              <input type="checkbox" className="sr-only" />
              <Columns3 aria-hidden />
              <span className="group-has-[:checked]/costos:hidden">Ver todas las columnas</span>
              <span className="hidden group-has-[:checked]/costos:inline">Ver menos columnas</span>
            </label>
          </div>
        </CardHeader>
        <Table className="min-w-[560px] group-has-[:checked]/costos:min-w-[1100px]">
          <TableHeader>
            <TableRow>
              <TableHead>Plato</TableHead>
              <TableHead numeric>Porciones</TableHead>
              <TableHead numeric className={extra}>Materia prima / u</TableHead>
              <TableHead numeric className={extra}>MOD / u</TableHead>
              <TableHead numeric className={extra}>CIF total</TableHead>
              <TableHead numeric className={extra}>Gastos total</TableHead>
              <TableHead numeric className={extra}>Producción / u</TableHead>
              <TableHead numeric>Costo total / u</TableHead>
              <TableHead numeric className={extra}>Venta neta / u</TableHead>
              <TableHead numeric className={extra}>IGV / u</TableHead>
              <TableHead numeric>Precio final</TableHead>
              <TableHead numeric>Margen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.rows.map((row) => (
              <TableRow key={String(row.id)}>
                <TableCell className="font-bold text-heading">{row.name}</TableCell>
                <TableCell numeric>{formatQty(row.quantity)}</TableCell>
                <TableCell numeric className={extra}>{formatMoney(row.cmp, cur)}</TableCell>
                <TableCell numeric className={extra}>{formatMoney(row.mod, cur)}</TableCell>
                <TableCell numeric className={extra}>{formatMoney(row.cif, cur)}</TableCell>
                <TableCell numeric className={extra}>{formatMoney(row.expenses, cur)}</TableCell>
                <TableCell numeric className={extra}>{row.production ? formatMoney(row.production, cur) : <TableEmpty />}</TableCell>
                <TableCell numeric className="font-bold">
                  {row.complete ? formatMoney(row.complete, cur) : <TableEmpty />}
                </TableCell>
                <TableCell numeric className={extra}>{row.price ? formatMoney(row.price.net, cur) : <TableEmpty />}</TableCell>
                <TableCell numeric className={extra}>{row.price ? formatMoney(row.price.tax, cur) : <TableEmpty />}</TableCell>
                <TableCell numeric className="font-bold text-heading">
                  {row.price ? formatMoney(row.price.final, cur) : <TableEmpty />}
                </TableCell>
                <TableCell numeric className={cn(row.price?.margin?.isNegative() && "font-bold text-danger-text")}>{row.price ? pct(row.price.margin) : <TableEmpty />}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Section print="origen" title="Origen de los costos por plato" text="Materiales del lote con su precio y versión, y trabajo por porción. Abre un plato para ver su detalle.">
        <CardContent className="space-y-3">
          {result.rows.map((row) => (
            <Fold key={String(row.id)} label={row.name} note="materiales y operaciones">
              <div className="grid gap-4 text-sm lg:grid-cols-2">
                <div>
                  <p className="text-xs font-extrabold tracking-[0.06em] text-muted-foreground uppercase">Materiales del lote</p>
                  <ul className="mt-2 space-y-1.5">
                    {row.materialDetails.map((m, i) => (
                      <li key={i} className="flex justify-between gap-3">
                        <span>
                          {m.name}
                          <span className="block text-xs text-muted-foreground">
                            {m.origin} · {formatMoney(m.unitCost, cur, 4)} · versión #{String(m.version)} · bruto {formatQty(m.gross, 4)}
                          </span>
                        </span>
                        <span className="tabular-nums">{formatMoney(m.amount, cur, 4)}</span>
                      </li>
                    ))}
                    {!row.materialDetails.length && <li className="text-muted-foreground">Sin líneas de materiales.</li>}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-extrabold tracking-[0.06em] text-muted-foreground uppercase">Trabajo por porción</p>
                  <ul className="mt-2 space-y-1.5">
                    {row.laborDetails.map((l, i) => (
                      <li key={i} className="flex justify-between gap-3">
                        <span>
                          {l.name} · {l.activity}
                          <span className="block text-xs text-muted-foreground">
                            {l.byQuantity ? "Por porción" : `${formatQty(l.minutes, 4)} min × ${formatMoney(l.rate, cur, 4)}`}
                          </span>
                        </span>
                        <span className="tabular-nums">{formatMoney(l.amount, cur, 4)}</span>
                      </li>
                    ))}
                    {!row.laborDetails.length && <li className="text-muted-foreground">Sin operaciones calculadas.</li>}
                  </ul>
                  {row.price && (
                    <p className="mt-3 text-xs text-muted-foreground">
                      Sugerido antes de redondear {formatMoney(row.price.suggested, cur, 4)} · resultado por porción {formatMoney(row.price.result, cur)} · recargo {pct(row.price.markup)} ·
                      costo / venta neta {pct(row.price.costRatio)}
                    </p>
                  )}
                </div>
              </div>
            </Fold>
          ))}
        </CardContent>
      </Section>

      <Section print="insumos" title="Insumos para producir" text="Cantidades brutas con merma y rendimiento incluidos.">
        {result.requirements.length ? (
          <CardContent>
            <Fold label="Ver la lista de insumos" note={`${result.requirements.length} ${result.requirements.length === 1 ? "insumo" : "insumos"}`}>
              <Table className="min-w-[420px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Insumo</TableHead>
                    <TableHead numeric>Cantidad</TableHead>
                    <TableHead numeric>Costo total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.requirements.map((q) => (
                    <TableRow key={String(q.materialId)}>
                      <TableCell className="font-bold text-heading">{q.name}</TableCell>
                      <TableCell numeric>
                        {formatQty(q.quantity)} {q.unit}
                      </TableCell>
                      <TableCell numeric>{formatMoney(q.amount, cur)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Fold>
          </CardContent>
        ) : (
          <CardContent className="text-sm text-muted-foreground">Sin insumos registrados.</CardContent>
        )}
      </Section>
    </>
  );

  // ── Personal y gastos: capacidad (tabla plegada) y reparto de cada concepto (plegado). ──
  const personal = (
    <>
      <Section print="personal" title="Capacidad del personal" text="Requerido por el plan frente a lo disponible de cada trabajador.">
        <CardContent className="min-w-0 space-y-4">
          <CapacityChart data={charts.capacity} currency={cur} />
          {result.staff.length > 0 && (
            <Fold label="Ver la conciliación del personal" note="minutos y MOD por trabajador">
              <Table className="min-w-[960px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Trabajador</TableHead>
                    <TableHead>Base directa</TableHead>
                    <TableHead numeric>Porciones previstas / requeridas</TableHead>
                    <TableHead numeric>Min. disponibles</TableHead>
                    <TableHead numeric>Min. requeridos</TableHead>
                    <TableHead numeric>Exceso</TableHead>
                    <TableHead numeric>MOD disponible</TableHead>
                    <TableHead numeric>MOD asignada</TableHead>
                    <TableHead numeric>No absorbida</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.staff.map((s) => (
                    <TableRow key={String(s.id)} className={cn((s.excess.gt(0) || s.excessUnits.gt(0)) && "bg-danger-soft/60")}>
                      <TableCell className="font-bold text-heading">{s.name}</TableCell>
                      <TableCell>{s.directBasis === "quantity" ? "Porciones" : "Tiempo"}</TableCell>
                      <TableCell numeric>
                        {formatQty(s.plannedUnits)} / {formatQty(s.requiredUnits)}
                      </TableCell>
                      <TableCell numeric>{formatQty(s.minutes, 2)}</TableCell>
                      <TableCell numeric>{formatQty(s.required, 2)}</TableCell>
                      <TableCell numeric>{formatQty(s.excess, 2)}</TableCell>
                      <TableCell numeric>{formatMoney(s.cost, cur)}</TableCell>
                      <TableCell numeric>{formatMoney(s.assigned, cur)}</TableCell>
                      <TableCell numeric>{formatMoney(s.idle, cur)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Fold>
          )}
        </CardContent>
      </Section>

      <Section print="distribucion" title="Distribución de CIF y gastos" text="Cada concepto se reparte entre los platos con su base. Abre uno para ver cuánto le tocó a cada plato.">
        <CardContent className="space-y-3">
          {result.allocations.map((c) => (
            <Fold
              key={c.id}
              label={`${c.name} · ${formatMoney(c.amount, cur)}`}
              note={
                <>
                  {BASIS_LABEL[c.basis] ?? c.basis}
                  {"activity" in c && c.activity ? ` · ${c.activity}` : ""}
                  {!c.unassigned.isZero() && <span className="font-bold text-warning-text"> · sin asignar {formatMoney(c.unassigned, cur)}</span>}
                </>
              }
            >
              {c.justification && <p className="mb-2 text-xs text-muted-foreground">{c.justification}</p>}
              <Table className="min-w-[560px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Plato</TableHead>
                    <TableHead numeric>Base</TableHead>
                    <TableHead numeric>Asignado exacto</TableHead>
                    <TableHead numeric>En céntimos</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...c.exact].map(([key, amount]) => (
                    <TableRow key={String(key)}>
                      <TableCell>{rowName.get(String(key))}</TableCell>
                      <TableCell numeric>{formatQty(c.bases.get(key) ?? 0, 4)}</TableCell>
                      <TableCell numeric>{formatMoney(amount, cur, 4)}</TableCell>
                      <TableCell numeric>{formatMoney(c.rounded.get(key) ?? 0, cur)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Fold>
          ))}
          {!result.allocations.length && <p className="text-sm text-muted-foreground">Sin conceptos de distribución.</p>}
          {result.allocations.length > 0 && <p className="text-xs text-muted-foreground">El residuo de precisión va a la mayor base y los céntimos cuadran con el importe.</p>}
        </CardContent>
      </Section>
    </>
  );

  // ── Ventas y merma: real vs. presupuesto (una sola vez) y la merma del mes. ──
  const ventas = (
    <>
      <Section
        print="real"
        title="Real vs. presupuesto"
        text={
          snap ? (
            <>Ventas registradas de {period.label} frente al presupuesto v{budget!.number} publicado de este plan.</>
          ) : (
            <>Publica el plan para comparar las ventas registradas con su presupuesto.</>
          )
        }
      >
        {snap && charts.budget ? (
          <CardContent className="min-w-0 space-y-4">
            <BudgetChart data={charts.budget} currency={cur} />
            <Table className="min-w-[480px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Concepto</TableHead>
                  <TableHead numeric>Presupuesto</TableHead>
                  <TableHead numeric>Real</TableHead>
                  <TableHead numeric>Diferencia</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(
                  [
                    ["Ventas netas", snap.result.totals.sales, actual.net],
                    ["Materia prima", snap.result.totals.cmp, actual.materials],
                  ] as [string, string | null, Dec][]
                ).map(([k, b, a]) => (
                  <TableRow key={k}>
                    <TableCell>{k}</TableCell>
                    <TableCell numeric>{formatMoney(b, cur)}</TableCell>
                    <TableCell numeric>{formatMoney(a, cur)}</TableCell>
                    <TableCell numeric className="font-bold">
                      {b ? formatMoney(a.minus(b), cur) : <TableEmpty />}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <p className="flex items-start gap-2 text-xs text-muted-foreground">
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              El presupuesto es la fotografía publicada; las ventas reales usan el precio y el costo de materiales congelados de cada venta. Los gastos y la planilla del mes están
              en Ventas (punto de equilibrio).
            </p>
          </CardContent>
        ) : (
          <CardContent>
            <Link href={`/app/plan/${plan.id}`} className={buttonVariants({ variant: "outline", size: "lg" })}>
              Abrir el plan
            </Link>
          </CardContent>
        )}
      </Section>
      <WasteCard months={wasteMonths} currency={cur} month={month} />
    </>
  );

  const content: Record<ReportTab, React.ReactNode> = { resumen, platos, personal, ventas };

  return (
    <>
      <div className="print:hidden">{header}</div>
      {/* Encabezado solo del papel. */}
      <div className="hidden border-b border-line pb-3 print:block">
        <p className="font-brand text-2xl font-extrabold text-heading">{r.name}</p>
        <p className="text-sm text-ink-soft">
          Reporte de costos · {period.label} · {plan.name} · {fresh ? "Cálculo revisado" : "Vista previa"} · Impreso el {formatDate(limaToday())}
        </p>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-ink-soft">
          <strong className="text-heading">{plan.name}</strong> · {period.label} · {fresh ? "Cálculo revisado" : "Vista previa: revisa el cálculo en el plan"}. No se suman otros escenarios.
        </p>
        {plans.length > 1 && (
          <form className="flex gap-2 print:hidden">
            <select name="plan" defaultValue={String(plan.id)} aria-label="Plan del reporte" className="h-10 rounded-xl border border-transparent bg-field px-3 text-sm text-ink">
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.active ? " (activo)" : ""}
                </option>
              ))}
            </select>
            <button type="submit" className={buttonVariants({ variant: "outline" })}>
              Ver
            </button>
          </form>
        )}
      </div>

      <details data-note className="mt-4 rounded-2xl bg-info-soft px-4 py-3 text-sm text-info-text">
        <summary className="flex cursor-pointer list-none items-start gap-2">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            Costo completo gerencial del plan · {cur} · IGV {igvLabel(r.igvRate)}. <span className="font-bold underline underline-offset-2">Cómo se calcula</span>
          </span>
        </summary>
        <p className="mt-2 pl-6">
          Producción igual a ventas; sin inventarios ni productos en proceso. Es el costo completo para fijar precios; no es una valoración contable de inventarios.
        </p>
      </details>
      {!ok && (
        <div className="mt-4">
          <PlanStatusBox status={result.status} issues={result.issues} />
        </div>
      )}

      <ReportTabs tabs={TABS.map((tab) => ({ ...tab, content: content[tab.key] }))} />
    </>
  );
}
