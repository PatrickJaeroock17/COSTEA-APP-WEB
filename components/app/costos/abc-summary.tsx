import { AlertTriangle, ArrowDown, ArrowRight, ArrowUp, Split } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ABC_CAMBIO_RELEVANTE, type abcSummary } from "@/lib/abc-view";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

/** La conclusión del ABC en palabras, antes de las tablas: qué platos cuestan más o menos de lo que parecía. */
export function AbcSummary({ summary, incomplete, currency }: { summary: ReturnType<typeof abcSummary>; incomplete: boolean; currency: string }) {
  const { compared, relevant, shown, more, minor } = summary;
  if (!compared) return null;
  const count = relevant.length;
  const amount = formatMoney(ABC_CAMBIO_RELEVANTE.monto, currency);
  return (
    <Card className="mt-6 border-brand-200">
      <CardContent>
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white">
            <Split className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="font-brand text-xl font-extrabold text-heading">
              {count ? `Con ABC cambia el costo de ${count} ${count === 1 ? "plato" : "platos"}` : "Con ABC el costo por plato casi no cambia"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {count
                ? "Costo por porción al repartir los gastos según quién usa cada actividad."
                : `Ningún plato cambia ${amount} o más por porción, ni un ${Number(ABC_CAMBIO_RELEVANTE.proporcion) * 100} % de su costo.`}
            </p>
          </div>
        </div>
        {count > 0 && (
          <ul className="mt-4 divide-y divide-line-soft">
            {shown.map((c) => {
              const up = Number(c.difference) > 0;
              const Arrow = up ? ArrowUp : ArrowDown;
              return (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
                  <span className="flex min-w-0 items-center gap-2 font-bold text-heading">
                    <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg", up ? "bg-warning-soft text-warning-text" : "bg-success-soft text-success-text")}>
                      <Arrow className="size-4" aria-hidden />
                    </span>
                    <Link href={`/app/costos/${c.id}#por-que`} className="hover:underline">
                    {c.name}
                  </Link>
                  </span>
                  <span className={cn("ml-auto text-sm font-bold tabular-nums", up ? "text-warning-text" : "text-success-text")}>
                    cuesta {formatMoney(String(Math.abs(Number(c.difference))), currency)} {up ? "más" : "menos"}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        {more > 0 && <p className="text-sm font-bold text-heading">y {more} más</p>}
        {count > 0 && minor > 0 && <p className="mt-2 text-sm text-muted-foreground">Los demás platos cambian menos de {amount}.</p>}
        {incomplete && (
          <p className="mt-2 flex items-start gap-2 text-sm text-warning-text">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            Hay gastos por actividad que no llegan a ningún plato: las cifras están incompletas.
          </p>
        )}
        <a href="#abc" className={cn(buttonVariants({ variant: "outline" }), "mt-3")}>
          Ver comparación
          <ArrowRight aria-hidden />
        </a>
      </CardContent>
    </Card>
  );
}
