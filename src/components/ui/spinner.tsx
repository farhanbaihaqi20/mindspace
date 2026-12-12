import { cn } from "@/lib/utils";

/**
 * Spinner loading sesuai frame Figma "Loading — Spinner" (node 332:2,
 * page "QA — UI States"): cincin track tint, arc primary 120 derajat
 * dengan ujung membulat, animasi rotate 360 derajat, 0,8 detik, linear,
 * infinite. Ukuran Figma: 24 (kecil), 40 (sedang), 56 (besar); ukuran
 * lain (mis. 20 di dalam tombol) memakai geometri yang sama.
 * Warna memakai token DESIGN.md (primary/tint), tanpa hex mentah.
 */
type SpinnerProps = {
  size?: number;
  /** "primary" untuk permukaan terang, "onPrimary" di atas tombol primer/danger. */
  tone?: "primary" | "onPrimary";
  className?: string;
  /** Label untuk screen reader; kosongkan bila teks status sudah ada di sampingnya. */
  label?: string;
};

export function Spinner({
  size = 24,
  tone = "primary",
  className,
  label,
}: SpinnerProps) {
  return (
    <span
      role={label ? "status" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("inline-flex shrink-0", className)}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="ms-spinner"
      >
        <circle
          cx="20"
          cy="20"
          r="17.5"
          strokeWidth="5"
          className={
            tone === "onPrimary" ? "stroke-primary-foreground/30" : "stroke-tint"
          }
        />
        <path
          d="M20 2.5 A17.5 17.5 0 0 1 35.155 28.75"
          strokeWidth="5"
          strokeLinecap="round"
          className={
            tone === "onPrimary" ? "stroke-primary-foreground" : "stroke-primary"
          }
        />
      </svg>
    </span>
  );
}
