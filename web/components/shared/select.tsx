'use client';

import { createContext } from 'react';
import { Selector } from '@astryxdesign/core/Selector';

export interface SelectOption { value: string; label: string; description?: string; disabled?: boolean }
/**
 * Pass `label` for a visible Astryx field label, or `aria-label` when the surrounding UI already
 * names the control. Do not pair this with an external `<label htmlFor>`: the Astryx trigger owns
 * its label association.
 */
type SelectProps = { name?: string; value: string; onValueChange: (value: string) => void; options: SelectOption[]; placeholder?: string; disabled?: boolean; className?: string; 'data-testid'?: string }
  & ({ label: string; 'aria-label'?: never } | { label?: never; 'aria-label': string });

/**
 * Kept for call-site compatibility: fullscreen roots still provide themselves.
 * Astryx layers its own popover, so the value is not read here.
 */
export const PortalRootContext = createContext<HTMLElement | null>(null);

/** Adapter over the Astryx Selector. Business values are passed through without numeric coercion. */
export function Select({ name, value, onValueChange, options, placeholder = 'Choose an option', disabled, className, label, 'aria-label': ariaLabel, 'data-testid': testId }: SelectProps) {
  return (
    <div className={className}>
      <Selector
        label={label ?? ariaLabel ?? placeholder}
        isLabelHidden={!label}
        htmlName={name}
        value={value === '' ? undefined : value}
        onChange={onValueChange}
        options={options}
        placeholder={placeholder}
        isDisabled={disabled}
        width="100%"
        data-testid={testId}
      />
    </div>
  );
}
