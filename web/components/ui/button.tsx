import * as React from "react";
import { Button as AstryxButton } from "@astryxdesign/core/Button";
import { cn } from "@/lib/utils";

/**
 * Thin adapter over the Astryx Button (@astryxdesign/core/Button) so existing call
 * sites keep their `variant` / `size` / `disabled` / children API. Visuals come
 * from Astryx; do not restyle colour here.
 */
const variants = { default: "primary", outline: "secondary", ghost: "ghost", destructive: "destructive" } as const;
const sizes = { default: "md", sm: "sm" } as const;
type Variant = keyof typeof variants;
type Size = keyof typeof sizes;

/** Accessible name for Astryx's required `label`: aria-label, else the visible text. */
function textOf(node: React.ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children);
  return "";
}
const labelOf = (aria: string | undefined, children: React.ReactNode) => aria || textOf(children).replace(/\s+/g, " ").trim() || "Button";

export interface ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "type" | "color" | "defaultValue" | "defaultChecked"> {
  variant?: Variant;
  size?: Size;
  type?: "button" | "submit" | "reset";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "outline", size = "default", type = "button", disabled, children, "aria-label": ariaLabel, ...props }, ref) => (
    <AstryxButton
      ref={ref}
      type={type}
      label={labelOf(ariaLabel, children)}
      variant={variants[variant]}
      size={sizes[size]}
      isDisabled={disabled}
      className={cn("ui-button", className)}
      {...props}
    >
      {children}
    </AstryxButton>
  ),
);
Button.displayName = "Button";

export interface ButtonLinkProps {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  target?: string;
  rel?: string;
  "aria-label"?: string;
  children: React.ReactNode;
}

/** A link that looks like a Button (an `<a>` navigates; a `<button>` acts). Routed through next/link by the Astryx LinkProvider. */
export function ButtonLink({ href, variant = "outline", size = "default", className, target, rel, "aria-label": ariaLabel, children }: ButtonLinkProps) {
  return (
    <AstryxButton href={href} target={target} rel={rel} label={labelOf(ariaLabel, children)} variant={variants[variant]} size={sizes[size]} className={cn("ui-button", className)}>
      {children}
    </AstryxButton>
  );
}
