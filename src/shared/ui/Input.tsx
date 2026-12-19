import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from './cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftAddon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, helperText, error, leftAddon, id, className, ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-secondary"
        >
          {label}
          {props.required && <span className="text-status-danger ml-1">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        {leftAddon && (
          <span className="absolute left-3 text-ink-secondary pointer-events-none flex items-center">
            {leftAddon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : helperText ? helperId : undefined}
          className={cn(
            'w-full h-10 bg-elevated text-ink-primary text-base px-3 border border-line',
            'placeholder:text-ink-muted transition-colors',
            'hover:border-line-strong focus:border-accent-primary focus:outline-none',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            leftAddon ? 'pl-10' : '',
            error ? 'border-status-danger focus:border-status-danger' : '',
            className,
          )}
          {...props}
        />
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-xs text-status-danger font-medium">
          {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className="text-xs text-ink-secondary">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});
