"use client";

import { createContext, useContext, useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const ChoiceContext = createContext({ name: "", value: "", onChange: (_: string) => {}, disabled: false });
type GroupProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  isDisabled?: boolean;
  children: ReactNode;
  size?: "sm" | "md";
  className?: string;
};

export function SegmentedControl({ label, value, onChange, isDisabled = false, size, className, children }: GroupProps) {
  const name = useId();
  return <ChoiceContext.Provider value={{ name, value, onChange, disabled: isDisabled }}>
    <div role="radiogroup" aria-label={label} data-size={size} className={cn("ui-segmented", className)}>{children}</div>
  </ChoiceContext.Provider>;
}

type Item = { value: string; label: string; icon?: ReactNode };
export function SegmentedControlItem({ value, label, icon }: Item) {
  const group = useContext(ChoiceContext);
  return <label className="ui-segment">
    <input type="radio" name={group.name} value={value} checked={group.value === value}
      disabled={group.disabled} onChange={() => group.onChange(value)} />
    <span>{icon}{label}</span>
  </label>;
}

export function RadioList({ label, value, onChange, isDisabled = false, htmlName, children }: GroupProps & {
  htmlName: string; orientation?: "horizontal";
}) {
  return <ChoiceContext.Provider value={{ name: htmlName, value, onChange, disabled: isDisabled }}>
    <fieldset className="ui-radio-group"><legend>{label}</legend><div>{children}</div></fieldset>
  </ChoiceContext.Provider>;
}

export function RadioListItem({ value, label }: Item) {
  const group = useContext(ChoiceContext);
  return <label className="ui-check">
    <input type="radio" name={group.name} value={value} checked={group.value === value}
      disabled={group.disabled} onChange={() => group.onChange(value)} />{label}
  </label>;
}

export function SelectableCard({ label, isSelected, onChange, children }: {
  label: string; isSelected: boolean; onChange: () => void; children: ReactNode; width?: string;
}) {
  return <button type="button" className="ui-selectable-card" aria-label={label} aria-pressed={isSelected}
    onClick={onChange}>{children}</button>;
}
