import { useForm } from '@tanstack/react-form';
import {
  FormTextAreaField,
  FormTextField,
  SimpleForm,
} from '@shared/ui/FormLayout.js';
import {
  CategoryFormSchema,
  type CategoryFormValues,
} from '../model/catalog.forms.js';

export interface CategoryFormProps {
  idPrefix: string;
  initialValues?: CategoryFormValues;
  submitLabel: string;
  pendingLabel?: string;
  isPending: boolean;
  serverError?: string | null;
  onSubmit: (values: CategoryFormValues) => void;
  onCancel?: () => void;
}

export function CategoryForm({
  idPrefix,
  initialValues,
  submitLabel,
  pendingLabel = 'Saving...',
  isPending,
  serverError,
  onSubmit,
  onCancel,
}: CategoryFormProps) {
  const form = useForm({
    defaultValues: initialValues ?? { name: '', description: '' },
    validators: { onSubmit: CategoryFormSchema },
    onSubmit: ({ value }) => {
      onSubmit(CategoryFormSchema.parse(value));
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
        id={`${idPrefix}-name`}
        name="name"
        label="Category name"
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
