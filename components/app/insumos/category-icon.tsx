import { createElement } from "react";
import { materialCategoryIcon } from "@/lib/materials";
import { cn } from "@/lib/utils";

/** Ícono de la categoría del insumo en un cuadro redondeado. Decorativo: la categoría ya se lee junto al nombre. */
export function CategoryIcon({ category, className }: { category: string | null | undefined; className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700", className)}>
      {createElement(materialCategoryIcon(category), { className: "size-5" })}
    </span>
  );
}
