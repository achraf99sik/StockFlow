import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useHasPermission } from '@auth/index.js';
import { formatApiError } from '@shared/api/errors.js';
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
          <h2>New category</h2>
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
        <h2>Categories</h2>
        {feedback && <p role="status">{feedback}</p>}
        {categoriesQuery.isPending && <p>Loading categories...</p>}
        {categoriesQuery.isError && (
          <p role="alert">
            {formatApiError(
              categoriesQuery.error,
              'Failed to load categories.',
            )}
          </p>
        )}
        {categoriesQuery.data && categoriesQuery.data.length === 0 && (
          <p>No categories yet.</p>
        )}
        {categoriesQuery.data && categoriesQuery.data.length > 0 && (
          <ul>
            {categoriesQuery.data.map((category) => (
              <li key={category.id}>
                <h3>{category.name}</h3>
                <p>{category.description || 'No description.'}</p>
                {hasWrite && (
                  <div>
                    <button
                      type="button"
                      aria-label={`Edit ${category.name}`}
                      onClick={() => {
                        updateMutation.reset();
                        setEditingId(category.id);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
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
                      Archive
                    </button>
                  </div>
                )}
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
