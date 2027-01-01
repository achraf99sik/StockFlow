import { z } from 'zod';

export const ApiErrorSchema = z
  .object({
    statusCode: z.number().int(),
    error: z.string(),
    code: z.string(),
    message: z.union([z.string(), z.array(z.string())]),
    details: z.record(z.string(), z.unknown()).optional(),
    requestId: z.string().optional(),
    timestamp: z.string().optional(),
    path: z.string().optional(),
  })
  .strict();

export interface ApiClientErrorOptions {
  status: number;
  code: string;
  error: string;
  message: string | string[];
  details?: Record<string, unknown>;
  requestId?: string;
  timestamp?: string;
  path?: string;
  endpointPath?: string;
  cause?: unknown;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly error: string;
  readonly messages: readonly string[];
  readonly details?: Record<string, unknown>;
  readonly requestId?: string;
  readonly timestamp?: string;
  readonly path?: string;
  readonly endpointPath?: string;

  constructor(options: ApiClientErrorOptions) {
    const messages = Array.isArray(options.message)
      ? options.message
      : [options.message];
    super(messages.join('; ') || options.error, { cause: options.cause });
    this.name = 'ApiClientError';
    this.status = options.status;
    this.code = options.code;
    this.error = options.error;
    this.messages = messages;
    this.details = options.details;
    this.requestId = options.requestId;
    this.timestamp = options.timestamp;
    this.path = options.path;
    this.endpointPath = options.endpointPath;
  }

  // fallow-ignore-next-line unused-class-member -- asserted by client tests
  get isNetworkError(): boolean {
    return this.status === 0;
  }
}

export class ResponseValidationError extends Error {
  readonly endpointPath: string;
  readonly status: number;
  readonly issues: z.ZodIssue[];

  constructor(
    endpointPath: string,
    status: number,
    zodError: z.ZodError,
  ) {
    const summary = zodError.issues
      .map((i) => `${i.path.join('.') || '<root>'}: ${i.message}`)
      .join('; ');
    super(`Response validation failed for ${endpointPath} (HTTP ${status}): ${summary}`, {
      cause: zodError,
    });
    this.name = 'ResponseValidationError';
    this.endpointPath = endpointPath;
    this.status = status;
    this.issues = zodError.issues;
  }
}

export function formatApiError(
  error: unknown,
  fallback = 'Request failed.',
): string | null {
  if (!error) {
    return null;
  }

  if (error instanceof ApiClientError) {
    const joined = error.messages.filter(Boolean).join(' ').trim();
    return joined || error.message || fallback;
  }
  
  return fallback;
}
