import Link from "next/link";
import type { ComponentPropsWithRef, ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

type Variant = "default" | "outline" | "ghost" | "destructive";
type Size = "default" | "sm";
const variants = { default: "primary", outline: "secondary", ghost: "ghost", destructive: "destructive" } as const;

export function Button({ variant = "outline", size = "default", className, type = "button", ...props }:
  ComponentPropsWithRef<"button"> & { variant?: Variant; size?: Size }) {
  return <button {...props} type={type} data-variant={variants[variant]} data-size={size}
    className={cn("ui-button", className)} />;
}

export function ButtonLink({ href, variant = "outline", size = "default", className, ...props }:
  ComponentPropsWithoutRef<"a"> & { href: string; variant?: Variant; size?: Size }) {
  return <Link {...props} href={href} data-variant={variants[variant]} data-size={size}
    className={cn("ui-button", className)} />;
}
