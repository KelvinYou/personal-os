"use client";

import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type LabelProps = {
  label: string;
  description?: ReactNode;
  isLabelHidden?: boolean;
  isRequired?: boolean;
  isDisabled?: boolean;
  size?: "sm" | "md";
  controlClassName?: string;
};

function Field({ id, label, description, isLabelHidden, children, className }: Pick<LabelProps, "label" | "description" | "isLabelHidden"> & {
  id: string; children: ReactNode; className?: string;
}) {
  return <div className={cn("ui-field", className)}>
    <label className={isLabelHidden ? "sr-only" : undefined} htmlFor={id}>{label}</label>
    {children}
    {description && <small id={`${id}-description`}>{description}</small>}
  </div>;
}

type TextProps = Omit<ComponentPropsWithRef<"input">, "size" | "onChange" | "value"> & LabelProps & {
  value: string;
  onChange: (value: string) => void;
  htmlMaxLength?: number;
  hasClear?: boolean;
};

export function TextInput({ label, description, isLabelHidden, isRequired, isDisabled, size, id, htmlMaxLength,
  controlClassName, className, value, onChange, hasClear, ...props }: TextProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  return <Field id={fieldId} label={label} description={description} isLabelHidden={isLabelHidden} className={className}>
    <div className={hasClear ? "ui-number" : undefined}>
      <input {...props} id={fieldId} value={value} onChange={event => onChange(event.currentTarget.value)}
        aria-describedby={description ? `${fieldId}-description` : props["aria-describedby"]}
        required={isRequired} disabled={isDisabled} maxLength={htmlMaxLength ?? props.maxLength}
        data-size={size} className={cn("ui-input", controlClassName)} />
      {hasClear && value && !isDisabled && <button className="ui-clear" type="button" aria-label={`Clear ${label}`}
        onClick={() => { onChange(""); document.getElementById(fieldId)?.focus(); }}><X size={14} aria-hidden="true" /></button>}
    </div>
  </Field>;
}

export function TextArea({ label, description, isLabelHidden, isRequired, isDisabled, size, id, controlClassName,
  htmlMaxLength, className, value, onChange, ...props }: Omit<ComponentPropsWithRef<"textarea">, "value" | "onChange"> & LabelProps & {
  value: string; onChange: (value: string) => void; htmlMaxLength?: number;
}) {
  const generated = useId();
  const fieldId = id ?? generated;
  return <Field id={fieldId} label={label} description={description} isLabelHidden={isLabelHidden} className={className}>
    <textarea {...props} id={fieldId} value={value} onChange={event => onChange(event.currentTarget.value)}
      aria-describedby={description ? `${fieldId}-description` : props["aria-describedby"]}
      required={isRequired} disabled={isDisabled} maxLength={htmlMaxLength ?? props.maxLength}
      data-size={size} className={cn("ui-input", controlClassName)} />
  </Field>;
}

export function NumberInput({ label, description, isLabelHidden, isRequired, isDisabled, size, id, controlClassName,
  className, value, onChange, hasClear, isIntegerOnly, ...props }: Omit<ComponentPropsWithRef<"input">, "size" | "onChange" | "value"> & LabelProps & {
  value: number | null; onChange: (value: number | null) => void; hasClear?: boolean; isIntegerOnly?: boolean;
}) {
  const generated = useId();
  const fieldId = id ?? generated;
  return <Field id={fieldId} label={label} description={description} isLabelHidden={isLabelHidden} className={className}>
    <div className="ui-number">
      <input {...props} type="number" step={isIntegerOnly ? 1 : props.step ?? "any"} inputMode={isIntegerOnly ? "numeric" : "decimal"}
        id={fieldId} value={value ?? ""} onChange={event => {
          const input = event.currentTarget;
          if (input.validity.badInput) return;
          if (!input.value) onChange(null);
          else if (!isIntegerOnly || Number.isInteger(input.valueAsNumber)) onChange(input.valueAsNumber);
        }}
        aria-describedby={description ? `${fieldId}-description` : props["aria-describedby"]}
        required={isRequired} disabled={isDisabled} data-size={size} className={cn("ui-input", controlClassName)} />
      {hasClear && value !== null && !isDisabled && <button className="ui-clear" type="button" aria-label={`Clear ${label}`}
        onClick={() => { onChange(null); document.getElementById(fieldId)?.focus(); }}><X size={14} aria-hidden="true" /></button>}
    </div>
  </Field>;
}

export type DateInputProps = Omit<TextProps, "value" | "onChange" | "type"> & {
  value: string | undefined; onChange: (value: string | undefined) => void;
};

export function DateInput({ value, onChange, ...props }: DateInputProps) {
  return <TextInput {...props} type="date" value={value ?? ""} onChange={next => onChange(next || undefined)} />;
}

export function CheckboxInput({ label, value, onChange, isDisabled }: {
  label: string; value: boolean; onChange: (checked: boolean) => void; isDisabled?: boolean; size?: "sm" | "md";
}) {
  return <label className="ui-check"><input type="checkbox" checked={value} disabled={isDisabled}
    onChange={event => onChange(event.currentTarget.checked)} />{label}</label>;
}

export function Slider({ label, value, onChange, min, max, step, width, isLabelHidden, valueDisplay, formatValue }: {
  label: string; value: number; onChange: (value: number) => void; min: number; max: number; step: number;
  width?: number; isLabelHidden?: boolean; valueDisplay?: "none" | "text" | "tooltip"; formatValue?: (value: number) => string;
}) {
  const id = useId();
  const formatted = formatValue?.(value) ?? String(value);
  return <div className="ui-slider" style={{ width }}>
    <label className={isLabelHidden ? "sr-only" : undefined} htmlFor={id}>{label}</label>
    <input id={id} type="range" min={min} max={max} step={step} value={value}
      aria-valuetext={formatted} title={valueDisplay === "tooltip" ? formatted : undefined}
      onChange={event => onChange(event.currentTarget.valueAsNumber)} />
    {valueDisplay === "text" && <output htmlFor={id}>{formatted}</output>}
  </div>;
}
