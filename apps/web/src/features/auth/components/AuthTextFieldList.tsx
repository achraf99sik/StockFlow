import type { ReactNode } from 'react';
import type { AnyFormApi } from '@tanstack/react-form';
import { TextField, type FormFieldState } from '@shared/ui/FormFields.js';

export interface AuthFieldDescriptor {
  name: string;
  label: string;
  type: 'text' | 'email' | 'password';
  autoComplete: string;
}

interface AuthFieldForm {
  Field: (props: {
    name: string;
    children: (field: FormFieldState<string>) => ReactNode;
  }) => ReactNode;
}

export function AuthTextFieldList({
  form,
  idPrefix,
  fields,
}: {
  form: AnyFormApi;
  idPrefix: string;
  fields: ReadonlyArray<AuthFieldDescriptor>;
}) {
  const fieldForm = form as unknown as AuthFieldForm;
  return (
    <>
      {fields.map(({ name, label, type, autoComplete }) => (
        <fieldForm.Field key={name} name={name}>
          {(field) => (
            <TextField
              id={`${idPrefix}-${name}`}
              name={name}
              label={label}
              field={field}
              type={type}
              autoComplete={autoComplete}
            />
          )}
        </fieldForm.Field>
      ))}
    </>
  );
}
