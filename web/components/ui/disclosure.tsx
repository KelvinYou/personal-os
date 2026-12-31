"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function Collapsible({ trigger, children, defaultIsOpen = false, isOpen, onOpenChange, className, id, hidden }: {
  trigger: ReactNode;
  children: ReactNode;
  defaultIsOpen?: boolean;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  id?: string;
  hidden?: boolean;
}) {
  const contentId = useId();
  const [expanded, setExpanded] = useState(defaultIsOpen);
  const open = isOpen ?? expanded;
  return <div id={id} hidden={hidden} className={cn("ui-disclosure", className)}>
    <button className="ui-disclosure-trigger" type="button" aria-expanded={open} aria-controls={contentId}
      onClick={() => { if (isOpen === undefined) setExpanded(!open); onOpenChange?.(!open); }}>
      <span>{trigger}</span><ChevronDown size={16} aria-hidden="true" />
    </button>
    <div id={contentId} hidden={!open}>{children}</div>
  </div>;
}
