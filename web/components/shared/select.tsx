"use client";

import { useId } from "react";

export interface SelectOption { value: string; label: string; description?: string; disabled?: boolean }
type SelectProps = { name?: string; value: string; onValueChange: (value: string) => void; options: SelectOption[];
  placeholder?: string; disabled?: boolean; className?: string; "data-testid"?: string }
  & ({ label: string; "aria-label"?: never } | { label?: never; "aria-label": string });

export function Select({ name, value, onValueChange, options, placeholder = "Choose an option", disabled,
  className, label, "aria-label": ariaLabel, "data-testid": testId }: SelectProps) {
  const id = useId();
  return <div className={className}>
    <div className="ui-field">
      <label htmlFor={id} className={ariaLabel ? "sr-only" : undefined}>{label ?? ariaLabel}</label>
      <select id={id} name={name} value={value} disabled={disabled} className="ui-input ui-select" data-testid={testId}
        onChange={event => onValueChange(event.currentTarget.value)}>
        {!options.some(option => option.value === "") && <option value="" disabled>{placeholder}</option>}
        {options.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>
          {option.description ? `${option.label} · ${option.description}` : option.label}
        </option>)}
      </select>
    </div>
  </div>;
}
