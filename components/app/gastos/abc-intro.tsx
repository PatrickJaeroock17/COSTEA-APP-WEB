import { Split } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

/** Presenta el costeo por actividad mientras ningún gasto del mes lo usa. `children` es el botón para probarlo. */
export function AbcIntro({ children }: { children: React.ReactNode }) {
  return (
    <Card className="mt-6 border-brand-200 bg-brand-50">
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white">
          <Split className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-brand text-xl font-extrabold text-heading">Descubre cuánto cuesta de verdad cada plato</h2>
          <p className="mt-1 text-sm text-ink-soft">El gas no se gasta igual en un ceviche que en un arroz. Con el costeo por actividad (ABC), cada gasto va a los platos que de verdad lo usan.</p>
        </div>
        <div className="shrink-0">{children}</div>
      </CardContent>
    </Card>
  );
}
