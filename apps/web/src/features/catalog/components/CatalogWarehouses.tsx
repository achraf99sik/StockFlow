import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Pencil, Trash2 } from 'lucide-react';
import { useHasPermission } from '@auth/model/usePermission.js';
import { formatApiError } from '@shared/api/errors.js';
import { Button } from '@shared/ui/Button.js';
import { SectionHeader } from '@shared/ui/SectionHeader.js';
import {
  useArchiveWarehouseMutation,
  useCreateWarehouseMutation,
  useUpdateWarehouseMutation,
  warehousesQueryOptions,
} from '../api/catalog.queries.js';
import {
  buildCreateWarehouseBody,
  buildUpdateWarehouseBody,
} from '../model/catalog.forms.js';
import { WarehouseForm } from './WarehouseForm.js';

export function CatalogWarehouses() {
  const hasWrite = useHasPermission('catalog.write');
  const warehousesQuery = useQuery(warehousesQueryOptions());
  const createMutation = useCreateWarehouseMutation();
  const updateMutation = useUpdateWarehouseMutation();
  const archiveMutation = useArchiveWarehouseMutation();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [createFormVersion, setCreateFormVersion] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const archiveError = formatApiError(
    archiveMutation.error,
    'Failed to archive warehouse.',
  );

  return (
    <>
      {hasWrite && (
        <section>
          <header className="space-y-1">
            <h2>New warehouse</h2>
            <p>Add a stocking location for receipts, issues, transfers, and counts.</p>
          </header>
          <WarehouseForm
            key={createFormVersion}
            idPrefix="create-warehouse"
            submitLabel="Create warehouse"
            pendingLabel="Creating..."
            isPending={createMutation.isPending}
            serverError={formatApiError(
              createMutation.error,
              'Failed to create warehouse.',
            )}
            onSubmit={(values) => {
              setFeedback(null);
              createMutation.mutate(buildCreateWarehouseBody(values), {
                onSuccess: (warehouse) => {
                  setFeedback(`Warehouse "${warehouse.name}" created.`);
                  setCreateFormVersion((version) => version + 1);
                },
              });
            }}
          />
        </section>
      )}

      <section>
        <SectionHeader
          title="Warehouses"
          description="Active and archived warehouses available to this organization."
        />
        {feedback && <p role="status">{feedback}</p>}
        {warehousesQuery.isPending && (
          <p className="text-ink-500">Loading warehouses...</p>
        )}
        {warehousesQuery.isError && (
          <p role="alert">
            {formatApiError(
              warehousesQuery.error,
              'Failed to load warehouses.',
            )}
          </p>
        )}
        {warehousesQuery.data && warehousesQuery.data.length === 0 && (
          <p className="rounded-xl border border-dashed border-ink-300 bg-ink-50 px-4 py-8 text-center text-ink-500">
            No warehouses yet.
          </p>
        )}
        {warehousesQuery.data && warehousesQuery.data.length > 0 && (
          <ul className="grid gap-4 md:grid-cols-2">
            {warehousesQuery.data.map((warehouse) => (
              <li
                key={warehouse.id}
                className="flex flex-col gap-3 rounded-xl border border-ink-200 bg-ink-50/70 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <h3>
                      <Link
                        to="/catalog/warehouses/$warehouseId"
                        params={{ warehouseId: warehouse.id }}
                      >
                        {warehouse.name}
                      </Link>
                    </h3>
                    <p>
                      Code: <code>{warehouse.code}</code>
                    </p>
                    <p>{warehouse.description || 'No description.'}</p>
                  </div>
                  {hasWrite && (
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        aria-label={`Edit ${warehouse.name}`}
                        onClick={() => {
                          updateMutation.reset();
                          setEditingId(warehouse.id);
                        }}
                      >
                        <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        aria-label={`Archive ${warehouse.name}`}
                        disabled={archiveMutation.isPending}
                        onClick={() => {
                          setFeedback(null);
                          archiveMutation.mutate(
                            { warehouseId: warehouse.id },
                            {
                              onSuccess: () => {
                                if (editingId === warehouse.id) {
                                  setEditingId(null);
                                }
                                setFeedback(
                                  `Warehouse "${warehouse.name}" archived.`,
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
                <Link
                  to="/catalog/warehouses/$warehouseId"
                  params={{ warehouseId: warehouse.id }}
                  className="inline-flex items-center gap-1.5 text-sm no-underline"
                >
                  View warehouse stock
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                {hasWrite && editingId === warehouse.id && (
                  <WarehouseForm
                    idPrefix={`edit-warehouse-${warehouse.id}`}
                    initialValues={{
                      code: warehouse.code,
                      name: warehouse.name,
                      description: warehouse.description ?? '',
                    }}
                    submitLabel="Save changes"
                    isPending={updateMutation.isPending}
                    serverError={formatApiError(
                      updateMutation.error,
                      'Failed to update warehouse.',
                    )}
                    onCancel={() => {
                      updateMutation.reset();
                      setEditingId(null);
                    }}
                    onSubmit={(values) => {
                      setFeedback(null);
                      updateMutation.mutate(
                        {
                          warehouseId: warehouse.id,
                          body: buildUpdateWarehouseBody(values),
                        },
                        {
                          onSuccess: (updated) => {
                            setEditingId(null);
                            setFeedback(
                              `Warehouse "${updated.name}" updated.`,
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
