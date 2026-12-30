import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { useHasPermission } from '@auth/index.js';
import { formatApiError } from '@shared/api/errors.js';
import { formatDateTime } from '@shared/lib/format.js';
import { Button } from '@shared/ui/Button.js';
import { TextField } from '@shared/ui/FormFields.js';
import {
  barcodesQueryOptions,
  useCreateBarcodeMutation,
  useDeleteBarcodeMutation,
} from '../api/catalog.queries.js';
import {
  BarcodeFormSchema,
  buildCreateBarcodeBody,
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
      <header className="space-y-1">
        <h2>Barcodes</h2>
        <p>Assign scannable barcodes to speed up product selection.</p>
      </header>

      {barcodesQuery.isPending && (
        <p className="text-slate-500">Loading barcodes...</p>
      )}
      {barcodesQuery.isError && (
        <p role="alert">
          {formatApiError(barcodesQuery.error, 'Failed to load barcodes.')}
        </p>
      )}
      {barcodesQuery.data && barcodesQuery.data.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-slate-500">
          No barcodes recorded for this product.
        </p>
      )}
      {barcodesQuery.data && barcodesQuery.data.length > 0 && (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {barcodesQuery.data.map((barcode) => (
            <li
              key={barcode.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <div className="flex flex-wrap items-center gap-3">
                <code>{barcode.barcode}</code>{' '}
                <time
                  dateTime={barcode.createdAt}
                  className="text-xs text-slate-500"
                >
                  {formatDateTime(barcode.createdAt)}
                </time>
              </div>
              {hasWrite && (
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  aria-label={`Delete barcode ${barcode.barcode}`}
                  disabled={deleteMutation.isPending}
                  onClick={() => {
                    setFeedback(null);
                    deleteMutation.mutate(
                      { productId, barcodeId: barcode.id },
                      {
                        onSuccess: () => {
                          setFeedback(`Barcode "${barcode.barcode}" deleted.`);
                        },
                      },
                    );
                  }}
                >
                  Delete barcode
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {deleteError && <p role="alert">{deleteError}</p>}

      {hasWrite && (
        <form
          noValidate
          className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <h3>Add barcode</h3>
          <form.Field name="barcode">
            {(field) => (
              <TextField
                id="catalog-barcode"
                name="barcode"
                label="Barcode"
                field={field}
              />
            )}
          </form.Field>

          {createError && <p role="alert">{createError}</p>}
          {feedback && <p role="status">{feedback}</p>}

          <Button type="submit" variant="primary" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Adding...' : 'Add barcode'}
          </Button>
        </form>
      )}
    </section>
  );
}
