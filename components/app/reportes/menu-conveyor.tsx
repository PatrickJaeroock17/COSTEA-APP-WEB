"use client";

import { useMemo, useState } from "react";
import { type ConveyorDish, DishConveyorMenu } from "@/components/ui/dish-conveyor-menu";
import { formatMoney, formatQty } from "@/lib/format";
import { type MenuDish, QUADRANTS, type Quadrant } from "@/lib/menu-engineering";
import { pctText } from "./chart-kit";
import { QUADRANT_VARS } from "./menu-quadrants";

const TIER: Record<Quadrant, 1 | 2 | 3 | 4> = { star: 1, horse: 2, puzzle: 3, dog: 4 };
const LEGEND = { 1: "Estrella", 2: "Caballo", 3: "Puzzle", 4: "Perro" };
/** El aro de cada plato usa los colores de los cuadrantes. */
const TIER_VARS = {
  ...QUADRANT_VARS,
  "--tier-1": "var(--menu-star)",
  "--tier-2": "var(--menu-horse)",
  "--tier-3": "var(--menu-puzzle)",
  "--tier-4": "var(--menu-dog)",
} as React.CSSProperties;

/** Modo «explorar»: los platos con su foto. Elegir uno lo marca también en el gráfico y la tabla. */
export default function MenuConveyor({
  dishes,
  images,
  currency,
  active,
  onActiveChange,
}: {
  dishes: MenuDish[];
  /** Foto de cada plato por id de línea del plan. */
  images: Record<string, string | null>;
  currency: string;
  active: number | null;
  onActiveChange: (index: number | null) => void;
}) {
  // Pasar el cursor solo levanta el plato en la cinta; no cambia el plato elegido en la sección.
  const [preview, setPreview] = useState<number | null>(null);
  const items = useMemo<ConveyorDish[]>(
    () =>
      dishes.map((dish) => ({
        id: dish.id,
        name: dish.name,
        tag: QUADRANTS[dish.quadrant].label,
        tier: TIER[dish.quadrant],
        price: `Margen ${formatMoney(dish.contribution, currency)}`,
        description: QUADRANTS[dish.quadrant].action,
        details: [
          `${formatQty(dish.quantity)} porciones`,
          `${pctText(dish.mix)} de ventas`,
          ...(dish.negative ? ["Margen negativo"] : []),
          ...(dish.nearLimit ? ["Cerca del límite"] : []),
          ...(dish.impact ? [`+${formatMoney(dish.impact, currency)} al mes si sube ${formatMoney("1", currency, 0)} (est.)`] : []),
        ],
        image: images[dish.id] ?? null,
        href: `/app/costos/${dish.id}`,
      })),
    [dishes, images, currency],
  );

  return (
    <DishConveyorMenu
      items={items}
      legend={LEGEND}
      tierVars={TIER_VARS}
      aria-label="Explora tus platos"
      caption="Elige un plato para ver su margen y qué hacer con él."
      active={preview ?? active}
      selected={active}
      onActiveChange={(index, reason) => {
        if (reason === "hover") return setPreview(index);
        setPreview(null);
        onActiveChange(index);
      }}
    />
  );
}
