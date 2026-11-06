import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 rounded-control font-medium transition-[background-color,border-color,color,filter,transform] duration-150 ease-out select-none active:scale-[0.98] motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        /** Ação principal da tela: limão com texto grafite. */
        accent: "bg-accent font-semibold text-ink hover:brightness-95",
        /** Ação forte comum: grafite. */
        primary: "bg-brand-600 text-on-brand hover:bg-brand-700",
        secondary: "bg-brand-100 text-ink hover:bg-brand-50",
        outline: "border border-ink/15 bg-surface text-ink hover:bg-brand-50",
        ghost: "text-ink-soft hover:bg-brand-100 hover:text-ink",
        danger: "bg-urgent text-white hover:brightness-95",
        dangerOutline: "border border-urgent/30 bg-surface text-urgent hover:bg-urgent/5",
        success: "bg-st-ok text-white hover:brightness-95",
      },
      size: {
        sm: "h-9 px-3 text-sm",
        md: "h-11 px-4 text-sm",
        lg: "h-12 px-5 text-base",
        xl: "h-14 px-6 text-base",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

/**
 * `loading`: o spinner fica por cima do rótulo (que só fica transparente e segue legível para leitores
 * de tela), então o botão não muda de largura; e não esmaece como o desabilitado.
 */
export function Button({ className, variant, size, loading, disabled, children, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), loading && "disabled:opacity-100", className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && (
        <span className="absolute inset-0 grid place-items-center">
          <Loader2 className="size-4 animate-spin" aria-hidden />
        </span>
      )}
      <span className={cn("inline-flex items-center justify-center gap-[inherit] transition-opacity duration-150", loading && "opacity-0")}>{children}</span>
    </button>
  );
}
