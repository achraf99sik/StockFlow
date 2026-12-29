import type { ReactNode } from 'react';
import { formatFieldError } from '@shared/lib/format.js';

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

export function FieldError({ errors }: { errors: ReadonlyArray<unknown> }) {
  if (errors.length === 0) return null;
  return <p role="alert">{errors.map(formatFieldError).join(', ')}</p>;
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
  return (
    <div>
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
      />
      {children}
      <FieldError errors={field.state.meta.errors} />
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
  return (
    <div>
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
      />
      <FieldError errors={field.state.meta.errors} />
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
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        name={name}
        rows={rows}
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(event) => field.handleChange(event.target.value)}
      />
      <FieldError errors={field.state.meta.errors} />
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
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        name={name}
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(event) => {
          const value = event.target.value as TValue;
          field.handleChange(value);
          onChange?.(value);
        }}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {children}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <FieldError errors={field.state.meta.errors} />
    </div>
  );
}
