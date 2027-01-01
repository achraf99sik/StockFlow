import { useForm } from '@tanstack/react-form';
import {
  FormTextAreaField,
  FormTextField,
  SimpleForm,
} from '@shared/ui/FormLayout.js';
import {
  WarehouseFormSchema,
  type WarehouseFormValues,
} from '../model/catalog.forms.js';

export interface WarehouseFormProps {
  idPrefix: string;
  initialValues?: WarehouseFormValues;
  submitLabel: string;
  pendingLabel?: string;
  isPending: boolean;
  serverError?: string | null;
  onSubmit: (values: WarehouseFormValues) => void;
  onCancel?: () => void;
}

export function WarehouseForm({
  idPrefix,
  initialValues,
  submitLabel,
  pendingLabel = 'Saving...',
  isPending,
  serverError,
  onSubmit,
  onCancel,
}: WarehouseFormProps) {
  const form = useForm({
    defaultValues: initialValues ?? { code: '', name: '', description: '' },
    validators: { onSubmit: WarehouseFormSchema },
    onSubmit: ({ value }) => {
      onSubmit(WarehouseFormSchema.parse(value));
    },
  });

  return (
    <SimpleForm
      onSubmit={() => void form.handleSubmit()}
      serverError={serverError}
      isPending={isPending}
      submitLabel={submitLabel}
      pendingLabel={pendingLabel}
      onCancel={onCancel}
    >
      <FormTextField
        form={form}
        id={`${idPrefix}-code`}
        name="code"
        label="Warehouse code"
      />
      <FormTextField
        form={form}
        id={`${idPrefix}-name`}
        name="name"
        label="Warehouse name"
      />
      <FormTextAreaField
        form={form}
        id={`${idPrefix}-description`}
        name="description"
        label="Description"
      />
    </SimpleForm>
  );
}
