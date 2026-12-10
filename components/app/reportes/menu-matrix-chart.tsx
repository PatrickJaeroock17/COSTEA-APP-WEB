"use client";

import { CartesianGrid, ReferenceArea, ReferenceLine, Scatter, ScatterChart, XAxis, YAxis } from "recharts";
import { type ChartConfig, ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { formatQty } from "@/lib/format";
import { type MenuDish, QUADRANTS, niceAxis } from "@/lib/menu-engineering";
import { axisMoney, datumTooltip, money, pctText } from "./chart-kit";
import { quadrantColor } from "./menu-quadrants";

const config = {} satisfies ChartConfig;

type Point = { x: number; y: number; index: number; dish: MenuDish };

/** Nombre del cuadrante en su esquina. */
const corner = (value: string, position: "insideTopLeft" | "insideTopRight" | "insideBottomLeft" | "insideBottomRight", fill: string) => ({
  value,
  position,
  fill,
  fontSize: 12,
  fontWeight: 700,
});

export default function MenuMatrixChart({
  dishes,
  popularity,
  average,
  currency,
  active,
  onActiveChange,
}: {
  dishes: MenuDish[];
  popularity: string;
  average: string;
  currency: string;
  active: number | null;
  onActiveChange: (index: number | null) => void;
}) {
  const points: Point[] = dishes.map((dish, index) => ({ x: Number(dish.mix) * 100, y: Number(dish.contribution), index, dish }));
  const cutX = Number(popularity) * 100;
  const cutY = Number(average);
  const x = niceAxis([...points.map((p) => p.x), cutX], { fromZero: true });
  const y = niceAxis([...points.map((p) => p.y), cutY]);
  const [x0, x1] = x.domain;
  const [y0, y1] = y.domain;
  // El plato elegido se dibuja al final para quedar encima.
  const ordered = [...points].sort((a, b) => Number(a.index === active) - Number(b.index === active));

  const tooltip = datumTooltip<Point>(({ dish }) => ({
    title: `${dish.number}. ${dish.name}`,
    rows: [
      { label: "Cuadrante", value: QUADRANTS[dish.quadrant].label, color: quadrantColor(dish.quadrant) },
      { label: "Porciones", value: formatQty(dish.quantity) },
      { label: "Parte de las ventas", value: pctText(dish.mix) },
      { label: "Precio neto / u", value: money(dish.net, currency) },
      { label: "Margen de contribución / u", value: money(dish.contribution, currency), strong: true },
    ],
  }));

  const marker = (props: unknown) => {
    const { cx, cy, payload } = props as { cx?: number; cy?: number; payload?: Point };
    if (cx === undefined || cy === undefined || !payload) return <g />;
    const selected = payload.index === active;
    // Puntos más chicos en celular para que no se tapen.
    return (
      <g className="cursor-pointer" data-point={payload.index} onClick={() => onActiveChange(selected ? null : payload.index)}>
        {selected && <circle cx={cx} cy={cy} r={17} className="fill-lime-500 stroke-brand-900 [r:13px] sm:[r:17px] print:[r:13px]" strokeWidth={2} />}
        <circle cx={cx} cy={cy} r={12} style={{ fill: quadrantColor(payload.dish.quadrant) }} className="stroke-white [r:9px] sm:[r:12px] print:[r:9px]" strokeWidth={1.5} />
        <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" className="pointer-events-none fill-white text-[10px] font-bold sm:text-[11px]">
          {payload.dish.number}
        </text>
      </g>
    );
  };

  return (
    // La tabla de debajo es el equivalente accesible y con teclado de este gráfico.
    <div role="img" aria-label="Matriz de ingeniería de menú: popularidad en horizontal y margen de contribución en vertical. Los mismos datos están en la tabla.">
      <ChartContainer config={config} className="aspect-auto h-[340px] w-full sm:h-[400px]">
        <ScatterChart margin={{ top: 8, right: 12, bottom: 18, left: 0 }} accessibilityLayer={false}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            type="number"
            dataKey="x"
            domain={x.domain}
            ticks={x.ticks}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => `${v} %`}
            label={{ value: "Parte de las porciones vendidas", position: "insideBottom", offset: -12, className: "fill-ink-soft", fontSize: 12 }}
          />
          <YAxis type="number" dataKey="y" domain={y.domain} ticks={y.ticks} width={54} tickLine={false} axisLine={false} tickFormatter={axisMoney(currency)} />
          <ReferenceArea x1={cutX} x2={x1} y1={cutY} y2={y1} fill={quadrantColor("star")} fillOpacity={0.06} label={corner("Estrellas", "insideTopRight", quadrantColor("star"))} />
          <ReferenceArea x1={cutX} x2={x1} y1={y0} y2={cutY} fill={quadrantColor("horse")} fillOpacity={0.06} label={corner("Caballos", "insideBottomRight", quadrantColor("horse"))} />
          <ReferenceArea x1={x0} x2={cutX} y1={cutY} y2={y1} fill={quadrantColor("puzzle")} fillOpacity={0.06} label={corner("Puzzles", "insideTopLeft", quadrantColor("puzzle"))} />
          <ReferenceArea x1={x0} x2={cutX} y1={y0} y2={cutY} fill={quadrantColor("dog")} fillOpacity={0.06} label={corner("Perros", "insideBottomLeft", quadrantColor("dog"))} />
          <ReferenceLine x={cutX} stroke="var(--muted-foreground)" strokeDasharray="5 4" />
          <ReferenceLine y={cutY} stroke="var(--muted-foreground)" strokeDasharray="5 4" />
          <ChartTooltip cursor={false} content={tooltip} />
          <Scatter data={ordered} shape={marker} isAnimationActive={false} />
        </ScatterChart>
      </ChartContainer>
    </div>
  );
}
