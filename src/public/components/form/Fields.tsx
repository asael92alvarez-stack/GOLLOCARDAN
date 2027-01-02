import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { AlertTriangle, Minus, Plus } from 'lucide-react';
import { clampQuantity } from '../../lib/forms';
import { inputClass, labelClass } from '../../lib/ui';

interface FieldShellProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  className?: string;
}

function LabelContent({ label, optional }: { label: string; optional?: boolean }) {
  return (
    <>
      {label}
      {optional && (
        <span className="ml-1.5 font-normal normal-case tracking-normal text-steel/80">
          (opcional)
        </span>
      )}
    </>
  );
}

export function FieldError({ id, children }: { id: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex items-start gap-1.5 text-[12px] font-semibold leading-snug text-red"
    >
      <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

function describedByFor(id: string, error?: string, hint?: string): string | undefined {
  const ids = [error ? `${id}-error` : '', hint && !error ? `${id}-hint` : ''].filter(Boolean);
  return ids.length ? ids.join(' ') : undefined;
}

export function TextField({
  id,
  label,
  error,
  hint,
  optional,
  className = '',
  ...inputProps
}: FieldShellProps & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        <LabelContent label={label} optional={optional} />
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedByFor(id, error, hint)}
        className={inputClass}
        {...inputProps}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-[12px] leading-snug text-steel">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

export function SelectField({
  id,
  label,
  error,
  hint,
  optional,
  className = '',
  children,
  ...selectProps
}: FieldShellProps & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        <LabelContent label={label} optional={optional} />
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedByFor(id, error, hint)}
        className={inputClass}
        {...selectProps}
      >
        {children}
      </select>
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-[12px] leading-snug text-steel">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

export function TextAreaField({
  id,
  label,
  error,
  hint,
  optional,
  className = '',
  ...textareaProps
}: FieldShellProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        <LabelContent label={label} optional={optional} />
      </label>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedByFor(id, error, hint)}
        className={`${inputClass} min-h-24 resize-y`}
        {...textareaProps}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-[12px] leading-snug text-steel">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

export function QuantityStepper({
  id,
  label,
  value,
  onChange,
  error,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  error?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="inline-flex items-stretch rounded-plate border-2 border-ink/20 bg-surface">
        <button
          type="button"
          onClick={() => onChange(Math.max(1, value - 1))}
          disabled={value <= 1}
          aria-label="Disminuir cantidad"
          className="grid w-10 place-items-center text-ink transition-colors hover:bg-paper disabled:opacity-40"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          max={99}
          value={value}
          onChange={(event) => onChange(clampQuantity(Number(event.target.value)))}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-11 w-14 border-x-2 border-ink/20 bg-transparent text-center font-mono text-base font-bold tabular-nums text-ink"
        />
        <button
          type="button"
          onClick={() => onChange(Math.min(99, value + 1))}
          disabled={value >= 99}
          aria-label="Aumentar cantidad"
          className="grid w-10 place-items-center text-ink transition-colors hover:bg-paper disabled:opacity-40"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}
