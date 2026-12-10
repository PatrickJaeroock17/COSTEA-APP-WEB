import { AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { signedMoney } from "@/lib/abc-view";
import type { AbcComparison } from "@/lib/costing/abc";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Costo completo por porción con y sin reparto por actividad. Solo si algún gasto usa «Por actividad». */
export function AbcComparisonCard({ comparison, currency }: { comparison: AbcComparison; currency: string }) {
  if (!comparison.applies) return null;
  return (
    <Card id="abc" className="mt-6 min-w-0 scroll-mt-24">
      <CardHeader>
        <CardTitle>Tradicional vs ABC</CardTitle>
        <CardDescription>
          Costo total por porción. «Tradicional» reparte por unidades equivalentes los gastos que hoy van por actividad; el total del mes es el mismo, cambia a qué plato le toca.
        </CardDescription>
      </CardHeader>
      {!comparison.unassigned.isZero() && (
        <CardContent>
          <p className="flex items-start gap-2 rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning-text">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            {formatMoney(comparison.unassigned, currency)} por actividad no llega a ningún plato, así que el costo ABC está incompleto. Revisa que alguna receta del plan tenga minutos en esa
            actividad.
          </p>
        </CardContent>
      )}
      {/* En celular los dos costos van bajo el nombre, para que la diferencia se vea sin deslizar. */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Plato</TableHead>
            <TableHead numeric className="hidden sm:table-cell">
              Tradicional
            </TableHead>
            <TableHead numeric className="hidden sm:table-cell">
              Con ABC
            </TableHead>
            <TableHead numeric>Diferencia</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {comparison.rows.map((row) => {
            const up = row.difference?.toDecimalPlaces(2).gt(0);
            return (
              <TableRow key={String(row.id)}>
                <TableCell className="font-bold whitespace-normal text-heading">
                  {row.name}
                  {row.traditional && row.abc && (
                    <span className="mt-0.5 block text-xs font-normal text-muted-foreground sm:hidden">
                      {formatMoney(row.traditional, currency)} → {formatMoney(row.abc, currency)}
                    </span>
                  )}
                </TableCell>
                <TableCell numeric className="hidden sm:table-cell">
                  {row.traditional ? formatMoney(row.traditional, currency) : <TableEmpty />}
                </TableCell>
                <TableCell numeric className="hidden font-bold sm:table-cell">
                  {row.abc ? formatMoney(row.abc, currency) : <TableEmpty />}
                </TableCell>
                <TableCell numeric className={cn("font-bold", up && "text-warning-text")}>
                  {row.difference ? signedMoney(row.difference, currency) : <TableEmpty />}
                  {row.percent && (
                    <span className="block text-xs font-normal text-muted-foreground">
                      {up ? "+" : ""}
                      {row.percent.times(100).toFixed(1)} %
                    </span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}
