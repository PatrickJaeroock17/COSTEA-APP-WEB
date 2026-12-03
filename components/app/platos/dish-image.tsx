import Image from "next/image";
import { dishImage, dishInitials } from "@/lib/dish-images";
import { cn } from "@/lib/utils";

/** Foto referencial del plato en un marco 4:3 fijo; sin foto, un marcador con sus iniciales. */
export function DishImage({ name, sourceKey, sizes, className, priority }: { name: string; sourceKey?: string | null; sizes: string; className?: string; priority?: boolean }) {
  const src = dishImage({ name, source_key: sourceKey });
  return (
    <div className={cn("relative aspect-[4/3] overflow-hidden bg-brand-50", className)}>
      {src ? (
        <Image src={src} alt={`Foto referencial de ${name}`} fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <div role="img" aria-label={`${name}, sin foto`} className="flex size-full items-center justify-center">
          <span aria-hidden className="font-brand text-4xl font-extrabold text-brand-700">
            {dishInitials(name)}
          </span>
        </div>
      )}
    </div>
  );
}
