import Link from "next/link";
import type { ButtonHTMLAttributes, MouseEventHandler, ReactNode, Ref } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "destructive";
type Size = "sm" | "md" | "lg";
type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled" | "color"> & {
  label?: string;
  icon?: ReactNode;
  endContent?: ReactNode;
  variant?: Variant;
  size?: Size;
  isDisabled?: boolean;
  isIconOnly?: boolean;
  tooltip?: string;
  href?: string;
  target?: string;
  rel?: string;
  ref?: Ref<HTMLButtonElement>;
};

export function Button({ label, icon, endContent, variant = "secondary", size = "md", type = "button",
  isDisabled, isIconOnly, tooltip, href, target, rel, className, children, ref, ...props }: Props) {
  const classes = cn("ui-button", className);
  const content = <>{icon}{!isIconOnly && (children ?? label)}{endContent}</>;
  const attributes = { "aria-label": label, "data-variant": variant, "data-size": size,
    "data-icon-only": isIconOnly || undefined, className: classes, title: tooltip };
  if (href && !isDisabled) {
    const { onClick, id, tabIndex, "aria-current": current } = props;
    return <Link href={href} target={target} rel={rel} id={id} tabIndex={tabIndex}
      aria-current={current} onClick={onClick as MouseEventHandler<HTMLAnchorElement> | undefined} {...attributes}>{content}</Link>;
  }
  return <button ref={ref} type={type} disabled={isDisabled} {...attributes} {...props}>{content}</button>;
}

export function IconButton(props: Props) {
  return <Button {...props} isIconOnly tooltip={props.tooltip ?? props.label} />;
}

export function ToggleButton({ isPressed, onPressedChange, ...props }: Props & {
  isPressed: boolean;
  onPressedChange: (pressed: boolean) => void;
}) {
  return <Button {...props} aria-pressed={isPressed} onClick={() => onPressedChange(!isPressed)} />;
}
