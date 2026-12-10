"use client";

// Ingeniería de menú: matriz, plato elegido y tabla. Esta pieza es la dueña de la selección
// (`active` = posición del plato en `data.dishes`), que comparten la cinta, el gráfico y la tabla.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, ArrowDown, ArrowRight, ArrowUp, ChevronsUpDown } from "lucide-react";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoney, formatQty } from "@/lib/format";
import { MIN_DISHES, type MenuDish, type MenuEngineering as MenuData, type MenuSort, type MenuSortKey, QUADRANTS, type Quadrant, sortDishes } from "@/lib/menu-engineering";
import { reportTab } from "@/lib/report-summary";
import { cn } from "@/lib/utils";
import { pctText } from "./chart-kit";
import { QUADRANT_ICON, QUADRANT_VARS, QuadrantBadge, quadrantColor } from "./menu-quadrants";
import { MenuConveyor, MenuMatrixChart } from "./report-charts";

type Selection = { active: number | null; onActiveChange: (index: number | null) => void };

const costHref = (dish: MenuDish) => `/app/costos/${dish.id}`;
const impactText = (dish: MenuDish, currency: string) => `+${formatMoney(dish.impact, currency)} al mes`;

function Notices({ data }: { data: MenuData }) {
  const negative = data.dishes.filter((d) => d.negative).map((d) => d.name);
  const evaluated = (names: string[]) => (names.length === 1 ? "no se evalúa" : "no se evalúan");
  const notices = [
    negative.length > 0 && `El precio no cubre ni los materiales: ${negative.join(", ")}.`,
    data.withoutPortions.length > 0 && `Sin porciones en el plan, ${evaluated(data.withoutPortions)}: ${data.withoutPortions.join(", ")}.`,
    data.withoutPrice.length > 0 && `Sin precio, ${evaluated(data.withoutPrice)}: ${data.withoutPrice.join(", ")}.`,
    data.mixedUnits && "Los platos usan unidades distintas: la popularidad compara cantidades que no son equivalentes.",
  ].filter((n): n is string => Boolean(n));
  if (!notices.length) return null;
  return (
    <ul className="grid gap-1.5 rounded-2xl bg-warning-soft p-3 text-sm text-warning-text">
      {notices.map((n) => (
        <li key={n} className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {n}
        </li>
      ))}
    </ul>
  );
}

function Summary({ dishes }: { dishes: MenuDish[] }) {
  return (
    <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4 print:grid-cols-4">
      {(Object.keys(QUADRANTS) as Quadrant[]).map((q) => {
        const Icon = QUADRANT_ICON[q];
        const count = dishes.filter((d) => d.quadrant === q).length;
        return (
          <li key={q} className="flex items-start gap-2 rounded-2xl border border-line p-3">
            <Icon className="mt-0.5 size-4 shrink-0" style={{ color: quadrantColor(q) }} aria-hidden />
            <div className="min-w-0 text-xs">
              <p className="text-sm font-bold text-heading">
                {count} {(count === 1 ? QUADRANTS[q].label : QUADRANTS[q].plural).toLowerCase()}
              </p>
              <p className="text-muted-foreground">{QUADRANTS[q].rule}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Un cambio chico de precio, costo o ventas lo pasaría a otro cuadrante. */
function NearLimit({ className }: { className?: string }) {
  return <span className={cn("text-xs font-semibold whitespace-nowrap text-muted-foreground", className)}>cerca del límite</span>;
}

/** Plato elegido en el gráfico o la tabla: qué hacer con él y a dónde ir. */
function Picked({ dish, currency }: { dish: MenuDish | null; currency: string }) {
  return (
    <div aria-live="polite" className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-surface p-3 text-sm print:hidden">
      {dish ? (
        <>
          <div className="min-w-0 flex-1 basis-60">
            <p className="flex flex-wrap items-center gap-2 font-bold text-heading">
              {dish.number}. {dish.name} <QuadrantBadge quadrant={dish.quadrant} /> {dish.nearLimit && <NearLimit />}
            </p>
            <p className="mt-1 text-ink-soft">
              {QUADRANTS[dish.quadrant].action}
              {dish.impact && ` Estimado: ${impactText(dish, currency)} si el precio sin IGV sube ${formatMoney("1", currency, 0)} y vendes lo mismo.`}
            </p>
          </div>
          <Link href={costHref(dish)} className="inline-flex min-h-11 items-center gap-1.5 font-bold text-brand-600 hover:underline">
            Ver costo y precio <ArrowRight className="size-4" aria-hidden />
          </Link>
        </>
      ) : (
        <p className="text-muted-foreground">Elige un punto del gráfico o un plato de la tabla para ver qué hacer con él.</p>
      )}
    </div>
  );
}

function SortHead({ id, label, sort, onSort, numeric, className }: { id: MenuSortKey; label: string; sort: MenuSort; onSort: (key: MenuSortKey) => void; numeric?: boolean; className?: string }) {
  const on = sort.key === id;
  const Icon = !on ? ChevronsUpDown : sort.desc ? ArrowDown : ArrowUp;
  return (
    <TableHead numeric={numeric} aria-sort={on ? (sort.desc ? "descending" : "ascending") : "none"} className={cn("py-0", className)}>
      <button
        type="button"
        onClick={() => onSort(id)}
        className={cn(
          "inline-flex min-h-11 items-center gap-1 rounded-lg uppercase hover:text-heading focus-visible:outline-2 focus-visible:outline-ring print:hidden",
          numeric && "flex-row-reverse text-right",
          on && "text-heading",
        )}
      >
        {label}
        <Icon className="size-3.5 shrink-0" aria-hidden />
      </button>
      {/* En papel, texto simple: Chrome no repite los botones en el encabezado de la segunda hoja. */}
      <span aria-hidden className="hidden print:inline">{label}</span>
    </TableHead>
  );
}

function MenuTable({ dishes, currency, active, onActiveChange }: { dishes: MenuDish[]; currency: string } & Selection) {
  const [sort, setSort] = useState<MenuSort>({ key: "quantity", desc: true });
  // Primer clic: texto y cuadrante en orden normal; números de mayor a menor.
  const onSort = (key: MenuSortKey) => setSort((s) => (s.key === key ? { key, desc: !s.desc } : { key, desc: key !== "name" && key !== "quadrant" }));
  const head = { sort, onSort };
  return (
    <Table className="min-w-[860px] [&_td:not(:first-child)]:px-2.5 [&_th:not(:first-child)]:px-2.5">
      <TableHeader>
        <TableRow>
          <SortHead id="name" label="Plato" {...head} className="sticky left-0 z-10 bg-card pl-2 print:static" />
          <SortHead id="quadrant" label="Cuadrante" {...head} />
          <SortHead id="contribution" label="Margen contrib." numeric {...head} className="whitespace-normal" />
          <SortHead id="quantity" label="Porciones" numeric {...head} />
          <SortHead id="mix" label="% de ventas" numeric {...head} />
          <TableHead>Qué hacer</TableHead>
          <SortHead id="impact" label={`Si sube ${formatMoney("1", currency, 0)} (est.)`} numeric {...head} className="whitespace-normal" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {sortDishes(dishes, sort).map((dish) => {
          const index = dish.number - 1;
          const selected = active === index;
          return (
            // El clic del botón sube hasta la fila: toda la fila selecciona y el teclado usa el botón.
            <TableRow key={dish.id} data-state={selected ? "selected" : undefined} onClick={() => onActiveChange(selected ? null : index)} className="group/row cursor-pointer data-[state=selected]:bg-ink/8 data-[state=selected]:hover:bg-ink/8">
              <TableCell
                className={cn(
                  "sticky left-0 z-10 min-w-40 py-1 pr-1 pl-2 sm:min-w-44 print:static print:bg-transparent",
                  // La celda fija va opaca: el mismo gris neutro de la fila, mezclado con el blanco de la tarjeta.
                  selected ? "bg-[color-mix(in_oklab,var(--color-ink)_8%,var(--color-white))]" : "bg-card group-hover/row:bg-surface",
                )}
              >
                <button type="button" aria-pressed={selected} className="flex min-h-11 w-full items-center gap-2 rounded-lg text-left font-bold text-heading focus-visible:outline-2 focus-visible:outline-ring print:min-h-0">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white tabular-nums print:size-5" style={{ backgroundColor: quadrantColor(dish.quadrant) }}>
                    {dish.number}
                  </span>
                  <span className="min-w-0">{dish.name}</span>
                </button>
              </TableCell>
              <TableCell>
                <QuadrantBadge quadrant={dish.quadrant} />
                {dish.negative && <span className="mt-1 block text-xs font-bold whitespace-nowrap text-danger-text">Margen negativo</span>}
                {dish.nearLimit && <NearLimit className="mt-1 block pl-1" />}
              </TableCell>
              <TableCell numeric>
                <span className={cn("font-bold", dish.negative && "text-danger-text")}>{formatMoney(dish.contribution, currency)}</span>
                <span className="block text-xs whitespace-nowrap text-muted-foreground">completo {pctText(dish.fullMargin)}</span>
              </TableCell>
              <TableCell numeric>{formatQty(dish.quantity)}</TableCell>
              <TableCell numeric>{pctText(dish.mix)}</TableCell>
              <TableCell className="w-full min-w-48 py-2">
                {QUADRANTS[dish.quadrant].action}
                <Link
                  href={costHref(dish)}
                  onClick={(e) => e.stopPropagation()}
                  aria-label={`Ver costo y precio de ${dish.name}`}
                  className="flex min-h-9 w-fit items-center gap-1 text-xs font-bold whitespace-nowrap text-brand-600 hover:underline print:hidden"
                >
                  Ver costo y precio <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </TableCell>
              <TableCell numeric className="whitespace-nowrap">
                {dish.impact ? impactText(dish, currency) : <TableEmpty />}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

export function MenuEngineering({ data, images, currency }: { data: MenuData; images: Record<string, string | null>; currency: string }) {
  // La cinta solo se carga y se mueve con la pestaña Platos a la vista.
  const visible = reportTab(useSearchParams().get("tab")) === "platos";
  const [active, setActive] = useState<number | null>(null);

  if (data.status !== "ok" || data.popularity === null || data.average === null) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {data.status === "few"
            ? `Se necesitan al menos ${MIN_DISHES} platos con porciones y precio en el plan para compararlos entre sí.`
            : "Aún no hay platos con porciones y precio en este plan."}
        </p>
        <Notices data={data} />
      </div>
    );
  }

  // Al recargar puede haber menos platos: la selección anterior deja de valer.
  const current = active !== null && active < data.dishes.length ? active : null;
  const one = formatMoney("1", currency, 0);
  return (
    <div className="space-y-4" style={QUADRANT_VARS}>
      <Summary dishes={data.dishes} />
      <Notices data={data} />
      <div className="min-h-[420px] print:hidden">
        {visible && <MenuConveyor dishes={data.dishes} images={images} currency={currency} active={current} onActiveChange={setActive} />}
      </div>
      <div>
        <p className="text-xs font-semibold text-muted-foreground">Margen de contribución por porción</p>
        <MenuMatrixChart dishes={data.dishes} popularity={data.popularity} average={data.average} currency={currency} active={current} onActiveChange={setActive} />
        <p className="mt-2 text-xs text-muted-foreground">
          Es popular desde {pctText(data.popularity)} de las porciones (70 % de lo que le tocaría a cada plato). El margen es alto desde {formatMoney(data.average, currency)}, el promedio ponderado por porciones.
        </p>
      </div>
      <Picked dish={current === null ? null : data.dishes[current]} currency={currency} />
      <p className="text-xs text-muted-foreground xl:hidden print:hidden">Desliza la tabla hacia los lados para ver margen, porciones y qué hacer.</p>
      <MenuTable dishes={data.dishes} currency={currency} active={current} onActiveChange={setActive} />
      <p className="text-xs text-muted-foreground">
        Margen de contribución = precio sin IGV − materiales. No resta mano de obra, CIF ni gastos; el margen «completo» sí. «Si sube {one}» es una estimación: las porciones del plan por {one} más de precio sin IGV, si se vende lo mismo.
      </p>
    </div>
  );
}
