"use client";

import { useEffect, useRef, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, XAxis, YAxis } from "recharts";
import { type ChartConfig, ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { type AbcDatum, signedMoney } from "@/lib/abc-view";
import { zeroBasedDomain } from "@/lib/report-chart-axis";
import { Legend, NAME_AXIS, NameTick, datumTooltip, money, pctText, rowHeight, useChartAnimation } from "./chart-kit";

const MORE = "var(--color-warning)";
const LESS = "var(--chart-1)";
const config = { difference: { label: "Diferencia por porción", color: LESS } } satisfies ChartConfig;
const CHART_RIGHT = 12;

type Point = { name: string; difference: number; raw: AbcDatum };

/** Barras divergentes: cuánto cambia el costo por porción de cada plato al repartir por actividad. */
export default function AbcChart({ data, currency }: { data: AbcDatum[]; currency: string }) {
  const animate = useChartAnimation();
  const points: Point[] = data.map((d) => ({ name: d.name, difference: Number(d.difference), raw: d }));
  // Sin el símbolo de moneda en las barras: en celular deja el doble de espacio para dibujarlas.
  const label = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(2)}`;
  const tooltip = datumTooltip<Point>(({ raw }) => ({
    title: raw.name,
    rows: [
      { label: "Tradicional / u", value: money(raw.traditional, currency) },
      { label: "Con ABC / u", value: money(raw.abc, currency) },
      { label: "Diferencia", value: `${signedMoney(raw.difference, currency)} (${pctText(raw.percent)})`, strong: true },
    ],
  }));
  // Ancho real del gráfico, para reservar sitio a la etiqueta fuera de la barra (como en el de margen).
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const plot = width - NAME_AXIS.width - CHART_RIGHT;
  const widest = Math.max(...points.map((p) => label(p.difference).length), 4);
  const { domain, ticks } = zeroBasedDomain(
    points.map((p) => p.difference),
    plot > 0 ? (widest * 6.6 + 10) / plot : 0.3,
  );

  return (
    <div className="grid gap-3">
      <Legend
        items={[
          { label: "Cuesta más con ABC", color: MORE },
          { label: "Cuesta menos con ABC", color: LESS },
        ]}
      />
      <p className="text-xs text-muted-foreground">Diferencia por porción en {currency === "PEN" ? "soles" : currency}.</p>
      <div ref={box} className="min-w-0">
        <ChartContainer config={config} className="aspect-auto w-full" style={{ height: points.length * rowHeight(data.map((d) => d.name), 40) + 36 }}>
          <BarChart data={points} layout="vertical" margin={{ top: 4, right: CHART_RIGHT, bottom: 0, left: 0 }} accessibilityLayer>
            <CartesianGrid horizontal={false} strokeDasharray="3 3" />
            <XAxis type="number" tickLine={false} axisLine={false} domain={domain} ticks={ticks} allowDataOverflow tickFormatter={(v: number) => String(v).replace("-", "−")} />
            <YAxis type="category" dataKey="name" width={NAME_AXIS.width} tickLine={false} axisLine={false} tick={<NameTick />} interval={0} />
            <ReferenceLine x={0} stroke="var(--muted-foreground)" strokeOpacity={0.5} />
            <ChartTooltip cursor={{ fill: "var(--muted)" }} content={tooltip} />
            <Bar dataKey="difference" name="Diferencia" barSize={18} radius={4} isAnimationActive={animate} animationDuration={400}>
              {points.map((p) => (
                <Cell key={p.raw.id} fill={p.difference > 0 ? MORE : LESS} />
              ))}
              <LabelList
                dataKey="difference"
                content={({ x, y, width: w, height: h, value }) => {
                  const [bx, by, bw, bh, v] = [x, y, w, h, value].map(Number);
                  if ([bx, by, bw, bh, v].some(Number.isNaN)) return null;
                  const negative = v < 0;
                  return (
                    <text x={negative ? Math.min(bx, bx + bw) - 6 : Math.max(bx, bx + bw) + 6} y={by + bh / 2} textAnchor={negative ? "end" : "start"} dominantBaseline="central" className="fill-ink text-[11px] font-bold">
                      {label(v)}
                    </text>
                  );
                }}
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      </div>
    </div>
  );
}
