import { useId } from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from './cn';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  label?: string;
  placeholder?: string;
  value?: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  error?: string;
  helperText?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

export function Select({
  label,
  placeholder = 'Selecione uma opção',
  value,
  onValueChange,
  options,
  error,
  helperText,
  disabled,
  required,
  className,
}: SelectProps) {
  const triggerId = useId();

  return (
    <div className={cn('flex flex-col gap-1.5 w-full', className)}>
      {label && (
        <label
          htmlFor={triggerId}
          className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-secondary"
        >
          {label}
          {required && <span className="text-status-danger ml-1">*</span>}
        </label>
      )}
      <SelectPrimitive.Root value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectPrimitive.Trigger
          id={triggerId}
          aria-invalid={Boolean(error)}
          className={cn(
            'flex items-center justify-between w-full h-10 px-3 bg-elevated text-ink-primary text-base',
            'border border-line hover:border-line-strong focus:border-accent-primary focus:outline-none',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            error ? 'border-status-danger' : '',
          )}
        >
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon>
            <ChevronDown className="h-4 w-4 text-ink-secondary" strokeWidth={1.75} />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={4}
            className="z-50 min-w-[var(--radix-select-trigger-width)] bg-elevated border-2 border-line shadow-panel max-h-64 overflow-y-auto"
          >
            <SelectPrimitive.Viewport className="p-1">
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className={cn(
                    'relative flex items-center justify-between px-3 py-2 text-sm text-ink-primary cursor-pointer select-none',
                    'data-[highlighted]:bg-[var(--bg-hover)] data-[highlighted]:text-accent-primary data-[highlighted]:outline-none',
                    'data-[disabled]:opacity-40 data-[disabled]:cursor-not-allowed',
                  )}
                >
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator>
                    <Check className="h-4 w-4 text-accent-primary" strokeWidth={2} />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      {error ? (
        <p role="alert" className="text-xs text-status-danger font-medium">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-ink-secondary">{helperText}</p>
      ) : null}
    </div>
  );
}
