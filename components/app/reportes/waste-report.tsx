import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getAppContext } from "@/lib/auth";
import { getWasteReport } from "@/lib/data/waste";
import { formatDate, formatMoney, formatQty } from "@/lib/format";
import { monthKey } from "@/lib/report-summary";

type Months = Awaited<ReturnType<typeof getWasteReport>>;

/** «2026-12-…» → «dic 2026». */
export const monthLabel = (month: string) => formatDate(`${month}-01`).slice(2);

/** Historial de merma registrada; no depende del plan. Lo carga solo (páginas sin plan del mes). */
export async function WasteReport() {
  const { restaurant: r, period } = await getAppContext();
  if (!r) return null;
  return <WasteCard months={await getWasteReport(r.id)} currency={r.currency} month={period ? monthKey(period) : undefined} />;
}

function WasteTable({ months, currency }: { months: Months; currency: string }) {
  return (
    <Table className="min-w-[560px]">
      <TableHeader>
        <TableRow>
          <TableHead>Mes e insumo</TableHead>
          <TableHead>Motivo</TableHead>
          <TableHead numeric>Cantidad</TableHead>
          <TableHead numeric>Valor</TableHead>
        </TableRow>
      </TableHeader>
      {months.map((m) => (
        <TableBody key={m.month}>
          <TableRow className="bg-surface">
            <TableCell className="font-extrabold text-heading" colSpan={3}>
              {monthLabel(m.month)}
            </TableCell>
            <TableCell numeric className="font-extrabold text-heading">
              {formatMoney(m.value, currency)}
              {m.pending && <span className="block text-xs font-bold text-warning-text">Hay valores pendientes</span>}
            </TableCell>
          </TableRow>
          {m.lines.map((l) => (
            <TableRow key={`${l.materialId}-${l.reason}`}>
              <TableCell>{l.name}</TableCell>
              <TableCell>{l.reason}</TableCell>
              <TableCell numeric>
                {formatQty(l.quantity)} {l.unit}
              </TableCell>
              <TableCell numeric>{l.pending ? <span className="text-warning-text">Pendiente</span> : formatMoney(l.value, currency)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      ))}
    </Table>
  );
}

/** Merma del mes de trabajo a la vista; los demás meses, plegados. Sin `month`, todo el historial. */
export function WasteCard({ months, currency, month }: { months: Months; currency: string; month?: string }) {
  const current = month ? months.filter((m) => m.month === month) : months;
  const others = month ? months.filter((m) => m.month !== month) : [];
  return (
    <Card className="mt-6" data-print="merma">
      <CardHeader>
        <CardTitle>{month ? `Merma de ${monthLabel(month)}` : "Merma por mes"}</CardTitle>
        <CardDescription>Pérdidas registradas en Inventario (derrames, vencidos y otras), al costo promedio. No entra en el costo de los platos ni en la utilidad.</CardDescription>
      </CardHeader>
      {current.length ? (
        <WasteTable months={current} currency={currency} />
      ) : (
        <CardContent className="text-sm text-muted-foreground">
          {months.length ? "Sin merma registrada en este mes." : "Aún no hay merma registrada. Regístrala en Inventario."}
        </CardContent>
      )}
      {others.length > 0 && (
        <CardContent className="pt-4">
          <details className="group rounded-2xl bg-surface p-4 open:bg-white open:ring-1 open:ring-line">
            <summary className="cursor-pointer list-none font-bold text-heading">
              Ver otros meses <span className="font-normal text-muted-foreground">· {others.length}</span>
            </summary>
            <div className="mt-3">
              <WasteTable months={others} currency={currency} />
            </div>
          </details>
        </CardContent>
      )}
    </Card>
  );
}
