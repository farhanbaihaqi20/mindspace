import * as React from "react";
import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-control border border-transparent text-[14px] leading-5 font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        primary: "bg-primary text-primary-foreground hover:bg-primary/90",
        secondary:
          "border-border bg-background text-ink hover:bg-tint/60",
        outline:
          "border-border bg-surface text-ink hover:bg-tint/40",
        ghost: "text-ink hover:bg-tint/50",
        destructive: "bg-danger text-destructive-foreground hover:bg-danger/90",
        link: "h-auto px-0 text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-4",
        lg: "h-11 px-6",
        mobilePrimary: "h-12 px-6 lg:h-11",
        sm: "h-9 px-3 text-[13px]",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

type ButtonProps = ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    /**
     * Keadaan proses berjalan: spinner langsung tampil, tombol nonaktif
     * (tidak bisa diklik ulang / double submit), dan aria-busy terpasang.
     */
    loading?: boolean;
    /** Label selama loading, mis. "Menyimpan...". Bawaan: children tetap. */
    loadingLabel?: React.ReactNode;
  };

function Button({
  className,
  variant = "primary",
  size = "default",
  loading = false,
  loadingLabel,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const onFilledSurface =
    variant === "primary" || variant === "default" || variant === "destructive";

  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          <Spinner
            size={20}
            tone={onFilledSurface ? "onPrimary" : "primary"}
          />
          <span role="status">{loadingLabel ?? children}</span>
        </>
      ) : (
        children
      )}
    </ButtonPrimitive>
  );
}

export { Button, buttonVariants };
