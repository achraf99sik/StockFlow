import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Trash2 } from 'lucide-react';
import { useHasPermission } from '@auth/model/usePermission.js';
import { formatApiError } from '@shared/api/errors.js';
import { Button } from '@shared/ui/Button.js';
import { SectionHeader } from '@shared/ui/SectionHeader.js';
import {
  categoriesQueryOptions,
  useArchiveCategoryMutation,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
} from '../api/catalog.queries.js';
import {
  buildCreateCategoryBody,
  buildUpdateCategoryBody,
} from '../model/catalog.forms.js';
import { CategoryForm } from './CategoryForm.js';

export function CatalogCategories() {
  const hasWrite = useHasPermission('catalog.write');
  const categoriesQuery = useQuery(categoriesQueryOptions());
  const createMutation = useCreateCategoryMutation();
  const updateMutation = useUpdateCategoryMutation();
  const archiveMutation = useArchiveCategoryMutation();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [createFormVersion, setCreateFormVersion] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const archiveError = formatApiError(
    archiveMutation.error,
    'Failed to archive category.',
  );

  return (
    <>
      {hasWrite && (
        <section>
          <header className="space-y-1">
            <h2>New category</h2>
            <p>Group products to make catalog browsing and reporting easier.</p>
          </header>
          <CategoryForm
            key={createFormVersion}
            idPrefix="create-category"
            submitLabel="Create category"
            pendingLabel="Creating..."
            isPending={createMutation.isPending}
            serverError={formatApiError(
              createMutation.error,
              'Failed to create category.',
            )}
            onSubmit={(values) => {
              setFeedback(null);
              createMutation.mutate(buildCreateCategoryBody(values), {
                onSuccess: (category) => {
                  setFeedback(`Category "${category.name}" created.`);
                  setCreateFormVersion((version) => version + 1);
                },
              });
            }}
          />
        </section>
      )}

      <section>
        <SectionHeader
          title="Categories"
          description="All active product categories in the current organization."
        />
        {feedback && <p role="status">{feedback}</p>}
        {categoriesQuery.isPending && (
          <p className="text-ink-500">Loading categories...</p>
        )}
        {categoriesQuery.isError && (
          <p role="alert">
            {formatApiError(
              categoriesQuery.error,
              'Failed to load categories.',
            )}
          </p>
        )}
        {categoriesQuery.data && categoriesQuery.data.length === 0 && (
          <p className="rounded-xl border border-dashed border-ink-300 bg-ink-50 px-4 py-8 text-center text-ink-500">
            No categories yet.
          </p>
        )}
        {categoriesQuery.data && categoriesQuery.data.length > 0 && (
          <ul className="grid gap-4 md:grid-cols-2">
            {categoriesQuery.data.map((category) => (
              <li
                key={category.id}
                className="flex flex-col gap-3 rounded-xl border border-ink-200 bg-ink-50/70 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <h3>{category.name}</h3>
                    <p>{category.description || 'No description.'}</p>
                  </div>
                  {hasWrite && (
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        aria-label={`Edit ${category.name}`}
                        onClick={() => {
                          updateMutation.reset();
                          setEditingId(category.id);
                        }}
                      >
                        <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        aria-label={`Archive ${category.name}`}
                        disabled={archiveMutation.isPending}
                        onClick={() => {
                          setFeedback(null);
                          archiveMutation.mutate(
                            { categoryId: category.id },
                            {
                              onSuccess: () => {
                                if (editingId === category.id) {
                                  setEditingId(null);
                                }
                                setFeedback(
                                  `Category "${category.name}" archived.`,
                                );
                              },
                            },
                          );
                        }}
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        Archive
                      </Button>
                    </div>
                  )}
                </div>
                {hasWrite && editingId === category.id && (
                  <CategoryForm
                    idPrefix={`edit-category-${category.id}`}
                    initialValues={{
                      name: category.name,
                      description: category.description ?? '',
                    }}
                    submitLabel="Save changes"
                    isPending={updateMutation.isPending}
                    serverError={formatApiError(
                      updateMutation.error,
                      'Failed to update category.',
                    )}
                    onCancel={() => {
                      updateMutation.reset();
                      setEditingId(null);
                    }}
                    onSubmit={(values) => {
                      setFeedback(null);
                      updateMutation.mutate(
                        {
                          categoryId: category.id,
                          body: buildUpdateCategoryBody(values),
                        },
                        {
                          onSuccess: (updated) => {
                            setEditingId(null);
                            setFeedback(
                              `Category "${updated.name}" updated.`,
                            );
                          },
                        },
                      );
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
        {archiveError && <p role="alert">{archiveError}</p>}
      </section>
    </>
  );
}
