import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { useHasPermission } from '@auth/index.js';
import { formatApiError } from '@shared/api/errors.js';
import { formatDateTime } from '@shared/lib/format.js';
import {
  barcodesQueryOptions,
  useCreateBarcodeMutation,
  useDeleteBarcodeMutation,
} from '../api/catalog.queries.js';
import {
  BarcodeFormSchema,
  buildCreateBarcodeBody,
  formatFieldError,
} from '../model/catalog.forms.js';

export interface BarcodeManagerProps {
  productId: string;
}

export function BarcodeManager({ productId }: BarcodeManagerProps) {
  const hasWrite = useHasPermission('catalog.write');
  const barcodesQuery = useQuery(barcodesQueryOptions(productId));
  const createMutation = useCreateBarcodeMutation();
  const deleteMutation = useDeleteBarcodeMutation();
  const [feedback, setFeedback] = useState<string | null>(null);

  const form = useForm({
    defaultValues: { barcode: '' },
    validators: { onSubmit: BarcodeFormSchema },
    onSubmit: ({ value }) => {
      setFeedback(null);
      createMutation.mutate(
        {
          productId,
          body: buildCreateBarcodeBody(BarcodeFormSchema.parse(value)),
        },
        {
          onSuccess: (barcode) => {
            setFeedback(`Barcode "${barcode.barcode}" added.`);
            form.reset();
          },
        },
      );
    },
  });

  const createError = formatApiError(
    createMutation.error,
    'Failed to add barcode.',
  );
  const deleteError = formatApiError(
    deleteMutation.error,
    'Failed to delete barcode.',
  );

  return (
    <section>
      <h2>Barcodes</h2>

      {barcodesQuery.isPending && <p>Loading barcodes...</p>}
      {barcodesQuery.isError && (
        <p role="alert">
          {formatApiError(barcodesQuery.error, 'Failed to load barcodes.')}
        </p>
      )}
      {barcodesQuery.data && barcodesQuery.data.length === 0 && (
        <p>No barcodes recorded for this product.</p>
      )}
      {barcodesQuery.data && barcodesQuery.data.length > 0 && (
        <ul>
          {barcodesQuery.data.map((barcode) => (
            <li key={barcode.id}>
              <code>{barcode.barcode}</code>{' '}
              <time dateTime={barcode.createdAt}>
                {formatDateTime(barcode.createdAt)}
              </time>
              {hasWrite && (
                <button
                  type="button"
                  aria-label={`Delete barcode ${barcode.barcode}`}
                  disabled={deleteMutation.isPending}
                  onClick={() => {
                    setFeedback(null);
                    deleteMutation.mutate(
                      { productId, barcodeId: barcode.id },
                      {
                        onSuccess: () => {
                          setFeedback(
                            `Barcode "${barcode.barcode}" deleted.`,
                          );
                        },
                      },
                    );
                  }}
                >
                  Delete barcode
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {deleteError && <p role="alert">{deleteError}</p>}

      {hasWrite && (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <h3>Add barcode</h3>
          <form.Field name="barcode">
            {(field) => (
              <div>
                <label htmlFor="catalog-barcode">Barcode</label>
                <input
                  id="catalog-barcode"
                  name="barcode"
                  type="text"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
                {field.state.meta.errors.length > 0 && (
                  <p role="alert">
                    {field.state.meta.errors.map(formatFieldError).join(', ')}
                  </p>
                )}
              </div>
            )}
          </form.Field>

          {createError && <p role="alert">{createError}</p>}
          {feedback && <p role="status">{feedback}</p>}

          <button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Adding...' : 'Add barcode'}
          </button>
        </form>
      )}
    </section>
  );
}
