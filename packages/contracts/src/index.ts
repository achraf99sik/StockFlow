export * from './schemas.js';
export * from './api.js';
export * from './types.js';
export * from './version.js';
export * from './permissions.js';

export type UUID = string;

export type SyncOperationStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'CONFLICT'
  | 'RETRY'
  | 'FAILED';

export interface SyncOperation {
  id: UUID;
  operationType: string;
  entityType: string;
  entityId: UUID;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface SyncOperationResult {
  operationId: UUID;
  status: 'ACCEPTED' | 'REJECTED' | 'CONFLICT' | 'RETRY';
  message?: string;
  serverEntityId?: UUID;
  serverVersion?: number;
}

export interface SyncPushRequest {
  operations: SyncOperation[];
}

export interface SyncPushResponse {
  results: SyncOperationResult[];
}
