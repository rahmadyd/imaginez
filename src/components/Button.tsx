import { ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "destructive";

export function Button({
  variant = "primary",
  className,
  iconLeft,
  iconRight,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
}) {
  const variants: Record<Variant, string> = {
    primary: "btn-primary",
    secondary: "btn-secondary",
    ghost: "btn-ghost",
    destructive: "btn-destructive",
  };
  return (
    <button className={cn("btn", variants[variant], className)} {...props}>
      {iconLeft ? <span className="btn-icon" aria-hidden="true">{iconLeft}</span> : null}
      {children}
      {iconRight ? <span className="btn-icon" aria-hidden="true">{iconRight}</span> : null}
    </button>
  );
}
