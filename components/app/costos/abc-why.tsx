import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type AbcDatum, isRelevantChange, signedMoney } from "@/lib/abc-view";
import type { AbcReason } from "@/lib/costing/abc";
import { formatMoney, formatQty } from "@/lib/format";
import { cn } from "@/lib/utils";

/** En el detalle de un plato: qué gastos por actividad le suben o le bajan el costo, y por qué. */
export function AbcWhy({ change, reasons, currency }: { change: AbcDatum; reasons: AbcReason[]; currency: string }) {
  if (!reasons.length) return null;
  const difference = Number(change.difference);
  return (
    <Card id="por-que" className="mt-6 scroll-mt-24 border-brand-200">
      <CardHeader>
        <CardTitle>
          {isRelevantChange(change)
            ? `¿Por qué con ABC cuesta ${formatMoney(String(Math.abs(difference)), currency)} ${difference > 0 ? "más" : "menos"}?`
            : "Con ABC este plato casi no cambia"}
        </CardTitle>
        <CardDescription>Sin ABC, estos gastos se reparten entre todos los platos. Con ABC, según los minutos que cada plato usa la actividad.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-line-soft">
          {reasons.map((r) => (
            <li key={r.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <p className="font-bold text-heading">{r.name}</p>
                <p className={cn("ml-auto font-bold tabular-nums", r.difference.gt(0) ? "text-warning-text" : "text-success-text")}>{signedMoney(r.difference, currency)}</p>
              </div>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {r.minutes.gt(0)
                  ? `Usa ${formatQty(r.minutes, 2)} min de ${r.activity} por porción y se lleva el ${formatQty(r.share.times(100), 1)} % de este gasto.`
                  : `No usa ${r.activity}: con ABC no carga nada de este gasto.`}
              </p>
              <p className="mt-0.5 text-sm tabular-nums text-ink-soft">
                Por porción: <span className="whitespace-nowrap">sin ABC {formatMoney(r.traditional, currency)}</span> →{" "}
                <span className="whitespace-nowrap">con ABC {formatMoney(r.abc, currency)}</span>
              </p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
