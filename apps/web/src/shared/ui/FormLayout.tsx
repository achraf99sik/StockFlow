import type { ReactNode } from 'react';
import type { AnyFormApi } from '@tanstack/react-form';
import { Button } from './Button.js';
import {
  TextAreaField,
  TextField,
  type FormFieldState,
  type TextAreaFieldProps,
  type TextFieldProps,
} from './FormFields.js';

interface StringFieldForm {
  Field: (props: {
    name: string;
    children: (field: FormFieldState<string>) => ReactNode;
  }) => ReactNode;
}

export interface FormTextFieldProps
  extends Omit<TextFieldProps, 'field' | 'name'> {
  form: AnyFormApi;
  name: string;
}

export function FormTextField({ form, name, ...props }: FormTextFieldProps) {
  const fieldForm = form as unknown as StringFieldForm;
  return (
    <fieldForm.Field name={name}>
      {(field) => <TextField {...props} name={name} field={field} />}
    </fieldForm.Field>
  );
}

export interface FormTextAreaFieldProps
  extends Omit<TextAreaFieldProps, 'field' | 'name'> {
  form: AnyFormApi;
  name: string;
}

export function FormTextAreaField({
  form,
  name,
  ...props
}: FormTextAreaFieldProps) {
  const fieldForm = form as unknown as StringFieldForm;
  return (
    <fieldForm.Field name={name}>
      {(field) => <TextAreaField {...props} name={name} field={field} />}
    </fieldForm.Field>
  );
}

export interface SimpleFormProps {
  onSubmit: () => void;
  serverError?: string | null;
  isPending: boolean;
  submitLabel: string;
  pendingLabel?: string;
  onCancel?: () => void;
  children: ReactNode;
}

export function SimpleForm({
  onSubmit,
  serverError,
  isPending,
  submitLabel,
  pendingLabel = 'Saving...',
  onCancel,
  children,
}: SimpleFormProps) {
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      {children}

      {serverError && <p role="alert">{serverError}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="primary" disabled={isPending}>
          {isPending ? pendingLabel : submitLabel}
        </Button>
        {onCancel && (
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={isPending}
          >
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
