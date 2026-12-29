import { useState } from 'react';
import { ImportProductsRequestSchema } from '@stockflow/contracts';
import { useForm } from '@tanstack/react-form';
import { formatApiError } from '@shared/api/errors.js';
import { useImportProductsMutation } from '../api/catalog.queries.js';
import { formatFieldError } from '../model/catalog.forms.js';

export function ImportProductsForm() {
  const importMutation = useImportProductsMutation();
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const form = useForm({
    defaultValues: { csv: '' },
    validators: { onSubmit: ImportProductsRequestSchema },
    onSubmit: ({ value }) => {
      setFeedback(null);
      importMutation.mutate(
        { csv: value.csv },
        {
          onSuccess: (result) => {
            setFeedback(
              `Imported ${result.imported} ${
                result.imported === 1 ? 'product' : 'products'
              }.`,
            );
            form.reset();
            setFileName(null);
            setFileInputKey((key) => key + 1);
          },
        },
      );
    },
  });

  const serverError = formatApiError(
    importMutation.error,
    'Product import failed.',
  );

  return (
    <section>
      <h2>Import products</h2>
      <p>
        Upload a CSV file or paste CSV content. Required columns: name and
        sku. Optional columns: description, category, unit, and reorderLevel.
      </p>

      <div>
        <label htmlFor="catalog-import-file">CSV file</label>
        <input
          key={fileInputKey}
          id="catalog-import-file"
          name="catalogImportFile"
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) {
              setFileName(null);
              return;
            }
            setFileError(null);
            setFileName(file.name);
            void file
              .text()
              .then((text) => {
                form.setFieldValue('csv', text);
              })
              .catch(() => {
                setFileError('Failed to read the selected CSV file.');
              });
          }}
        />
        {fileName && <p>Selected file: {fileName}</p>}
        {fileError && <p role="alert">{fileError}</p>}
      </div>

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="csv">
          {(field) => (
            <div>
              <label htmlFor="catalog-import-csv">CSV content</label>
              <textarea
                id="catalog-import-csv"
                name="csv"
                rows={6}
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

        {serverError && <p role="alert">{serverError}</p>}
        {feedback && <p role="status">{feedback}</p>}

        <button type="submit" disabled={importMutation.isPending}>
          {importMutation.isPending ? 'Importing...' : 'Import products'}
        </button>
      </form>
    </section>
  );
}
