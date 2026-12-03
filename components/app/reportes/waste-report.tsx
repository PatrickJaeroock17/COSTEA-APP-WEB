import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getAppContext } from "@/lib/auth";
import { getWasteReport } from "@/lib/data/waste";
import { formatDate, formatMoney, formatQty } from "@/lib/format";

/** «2026-12-…» → «dic 2026». */
const monthLabel = (month: string) => formatDate(`${month}-01`).slice(2);

/** Historial de merma registrada; no depende del plan ni del mes de trabajo. */
export async function WasteReport() {
  const { restaurant: r } = await getAppContext();
  if (!r) return null;
  const months = await getWasteReport(r.id);
  return (
    <Card className="mt-6" data-print="merma">
      <CardHeader>
        <CardTitle>Merma por mes</CardTitle>
        <CardDescription>
          Derrames, vencidos y otras pérdidas registradas en Inventario, valoradas al costo promedio del kardex. Se informa aparte: no entra en el costo de los platos ni en la utilidad.
        </CardDescription>
      </CardHeader>
      {months.length ? (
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
                  {formatMoney(m.value, r.currency)}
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
                  <TableCell numeric>{l.pending ? <span className="text-warning-text">Pendiente</span> : formatMoney(l.value, r.currency)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          ))}
        </Table>
      ) : (
        <CardContent className="text-sm text-muted-foreground">Aún no hay merma registrada. Regístrala en Inventario.</CardContent>
      )}
    </Card>
  );
}
