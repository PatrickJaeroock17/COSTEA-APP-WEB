import Image from "next/image";
import { avatarColor, avatarImage, avatarInitials } from "@/lib/personal-avatar";
import { cn } from "@/lib/utils";

const SIZES = {
  md: { box: "size-10 text-sm", px: 40 },
  lg: { box: "size-12 text-lg", px: 48 },
} as const;

/** Avatar del trabajador: ilustración de su cargo si tiene género; si no, sus iniciales en un color fijo. */
export function EmployeeAvatar({ name, role, gender, size = "md", className }: { name: string; role: string; gender: string | null; size?: keyof typeof SIZES; className?: string }) {
  const s = SIZES[size];
  const src = avatarImage(role, gender);
  if (src) {
    return (
      <span className={cn("relative shrink-0 overflow-hidden rounded-full bg-brand-50", s.box, className)}>
        <Image src={src} alt={`Avatar de ${name}, ${role}`} width={s.px} height={s.px} className="size-full object-cover" />
      </span>
    );
  }
  return (
    <span role="img" aria-label={`Avatar de ${name}`} className={cn("grid shrink-0 place-items-center rounded-full font-brand font-extrabold", s.box, avatarColor(name), className)}>
      <span aria-hidden>{avatarInitials(name)}</span>
    </span>
  );
}
