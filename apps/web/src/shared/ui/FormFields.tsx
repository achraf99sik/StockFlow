import type { ReactNode } from 'react';
import { formatFieldError } from '@shared/lib/format.js';
import { SelectControl } from './Select.js';

export interface FormFieldState<TValue> {
  state: {
    value: TValue;
    meta: {
      errors: ReadonlyArray<unknown>;
    };
  };
  handleBlur: () => void;
  handleChange: (value: TValue) => void;
}

export interface FieldErrorProps {
  errors: ReadonlyArray<unknown>;
  id?: string;
}

export function FieldError({ errors, id }: FieldErrorProps) {
  if (errors.length === 0) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 border-0 bg-transparent p-0 text-sm font-medium text-rose-600"
    >
      {errors.map(formatFieldError).join(', ')}
    </p>
  );
}

export interface TextFieldProps {
  id: string;
  name: string;
  label: string;
  field: FormFieldState<string>;
  type?: 'text' | 'email' | 'password' | 'datetime-local' | 'search';
  autoComplete?: string;
  maxLength?: number;
  transform?: (value: string) => string;
  children?: ReactNode;
}

export function TextField({
  id,
  name,
  label,
  field,
  type = 'text',
  autoComplete,
  maxLength,
  transform,
  children,
}: TextFieldProps) {
  const hasError = field.state.meta.errors.length > 0;
  const errorId = `${id}-error`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        maxLength={maxLength}
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(event) => {
          const value = event.target.value;
          field.handleChange(transform ? transform(value) : value);
        }}
        aria-invalid={hasError ? true : undefined}
        aria-describedby={hasError ? errorId : undefined}
      />
      {children}
      <FieldError id={errorId} errors={field.state.meta.errors} />
    </div>
  );
}

export interface NumberFieldProps {
  id: string;
  name: string;
  label: string;
  field: FormFieldState<string>;
  min?: string;
  step?: string;
  inputMode?: 'decimal' | 'numeric';
}

export function NumberField({
  id,
  name,
  label,
  field,
  min,
  step = '0.001',
  inputMode = 'decimal',
}: NumberFieldProps) {
  const hasError = field.state.meta.errors.length > 0;
  const errorId = `${id}-error`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type="number"
        min={min}
        step={step}
        inputMode={inputMode}
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(event) => field.handleChange(event.target.value)}
        aria-invalid={hasError ? true : undefined}
        aria-describedby={hasError ? errorId : undefined}
        className="tabular-nums"
      />
      <FieldError id={errorId} errors={field.state.meta.errors} />
    </div>
  );
}

export interface TextAreaFieldProps {
  id: string;
  name: string;
  label: string;
  field: FormFieldState<string>;
  rows?: number;
}

export function TextAreaField({
  id,
  name,
  label,
  field,
  rows = 3,
}: TextAreaFieldProps) {
  const hasError = field.state.meta.errors.length > 0;
  const errorId = `${id}-error`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        name={name}
        rows={rows}
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(event) => field.handleChange(event.target.value)}
        aria-invalid={hasError ? true : undefined}
        aria-describedby={hasError ? errorId : undefined}
      />
      <FieldError id={errorId} errors={field.state.meta.errors} />
    </div>
  );
}

export interface SelectOption<TValue extends string> {
  value: TValue;
  label: string;
}

export interface SelectFieldProps<TValue extends string> {
  id: string;
  name: string;
  label: string;
  field: FormFieldState<TValue>;
  options: ReadonlyArray<SelectOption<TValue>>;
  placeholder?: string;
  children?: ReactNode;
  onChange?: (value: TValue) => void;
}

export function SelectField<TValue extends string>({
  id,
  name,
  label,
  field,
  options,
  placeholder,
  children,
  onChange,
}: SelectFieldProps<TValue>) {
  const hasError = field.state.meta.errors.length > 0;
  const errorId = `${id}-error`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id}>{label}</label>
      <SelectControl
        id={id}
        name={name}
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(event) => {
          const value = event.target.value as TValue;
          field.handleChange(value);
          onChange?.(value);
        }}
        aria-invalid={hasError ? true : undefined}
        aria-describedby={hasError ? errorId : undefined}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {children}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </SelectControl>
      <FieldError id={errorId} errors={field.state.meta.errors} />
    </div>
  );
}
