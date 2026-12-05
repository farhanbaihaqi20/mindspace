import { cn } from "@/lib/utils";

type MaterialIconProps = {
  name: string;
  size?: 18 | 20 | 22 | 24;
  filled?: boolean;
  className?: string;
};

export function MaterialIcon({
  name,
  size = 20,
  filled = false,
  className,
}: MaterialIconProps) {
  const sizeClass =
    size === 18
      ? "text-[18px]"
      : size === 22
        ? "text-[22px]"
        : size === 24
          ? "text-[24px]"
          : "text-[20px]";

  return (
    <span
      aria-hidden="true"
      className={cn("material-symbols-rounded shrink-0", sizeClass, className)}
      style={
        filled
          ? { fontVariationSettings: '"FILL" 1, "wght" 400, "GRAD" 0, "opsz" 24' }
          : undefined
      }
    >
      {name}
    </span>
  );
}
