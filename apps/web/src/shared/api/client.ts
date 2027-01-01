import type { z } from 'zod';
import {
  ApiClientError,
  ApiErrorSchema,
  ResponseValidationError,
} from './errors.js';
import { buildQueryString, type QueryValue } from './query.js';
import type {
  ContractEndpointShape,
  EndpointResponse,
  RequestArgs,
} from './types.js';

export type OnUnauthorizedHook = (context: {
  endpoint: ContractEndpointShape;
  request: RequestInit;
  url: string;
}) => Promise<Response | null> | Response | null;

export interface ApiClientConfig {
  baseUrl: string;
  getAccessToken: () => string | null | undefined;
  onUnauthorized?: OnUnauthorizedHook;
  fetchImpl?: typeof fetch;
}

export interface ApiClient {
  configure(partial: Partial<ApiClientConfig>): void;
  request<TEndpoint extends ContractEndpointShape>(
    endpoint: TEndpoint,
    ...args: RequestArgs<TEndpoint>
  ): Promise<EndpointResponse<TEndpoint>>;
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, '');
}

function buildUrl(
  baseUrl: string,
  endpoint: ContractEndpointShape,
  input?: {
    params?: Record<string, string | number>;
    query?: Record<string, QueryValue>;
  },
): string {
  const path = input?.params
    ? endpoint.buildPath(input?.params as Record<string, string> | undefined)
    : endpoint.path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const queryString = buildQueryString(input?.query);
  return `${normalizeBaseUrl(baseUrl)}${normalizedPath}${queryString}`;
}

async function parseErrorResponse(
  response: Response,
  endpointPath: string,
): Promise<ApiClientError> {
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    try {
      const json: unknown = await response.json();
      const parsed = ApiErrorSchema.safeParse(json);
      if (parsed.success) {
        return new ApiClientError({
          ...parsed.data,
          status: parsed.data.statusCode,
          endpointPath,
        });
      }
    } catch {
      // Fall through to generic HTTP error below.
    }
  }

  let fallbackText = response.statusText || 'Request failed';
  try {
    const text = await response.text();
    if (text.trim()) fallbackText = text.trim();
  } catch {
    // Ignore secondary read failure.
  }

  return new ApiClientError({
    status: response.status,
    error: response.statusText || 'HTTP Error',
    code: `HTTP_${response.status}`,
    message: fallbackText,
    endpointPath,
  });
}

function parseSuccessResponse<TSchema extends z.ZodTypeAny>(
  response: Response,
  endpoint: ContractEndpointShape & { response: TSchema },
  endpointPath: string,
): Promise<z.infer<TSchema>> {
  return (async () => {
    if (response.status === 204) {
      const result = endpoint.response.safeParse(undefined);
      if (!result.success) {
        throw new ResponseValidationError(endpointPath, response.status, result.error);
      }
      return result.data;
    }

    if (endpoint.contentType === 'text/csv') {
      const rawText = await response.text();
      const payload = rawText.length === 0 ? undefined : rawText;
      const result = endpoint.response.safeParse(payload);
      if (!result.success) {
        throw new ResponseValidationError(endpointPath, response.status, result.error);
      }
      return result.data;
    }

    const rawText = await response.text();
    const payload: unknown = rawText.length === 0 ? undefined : JSON.parse(rawText);
    const result = endpoint.response.safeParse(payload);
    if (!result.success) {
      throw new ResponseValidationError(endpointPath, response.status, result.error);
    }
    return result.data;
  })();
}

export function createApiClient(initialConfig: ApiClientConfig): ApiClient {
  let config: ApiClientConfig = { ...initialConfig };

  return {
    configure(partial) {
      config = { ...config, ...partial };
    },

    async request(endpoint, ...args) {
      const input = args[0] as
        | {
            params?: Record<string, string | number>;
            query?: Record<string, QueryValue>;
            body?: unknown;
            signal?: AbortSignal;
          }
        | undefined;

      const url = buildUrl(config.baseUrl, endpoint, input);
      const headers = new Headers();

      if (endpoint.requiresAuth) {
        const token = config.getAccessToken();
        if (token) {
          headers.set('Authorization', `Bearer ${token}`);
        }
      }

      const init: RequestInit = {
        method: endpoint.method,
        headers,
        signal: input?.signal,
      };

      if (input?.body !== undefined) {
        headers.set('Content-Type', 'application/json');
        init.body = JSON.stringify(input.body);
      }

      const fetchImpl = config.fetchImpl ?? fetch;
      let response: Response;

      try {
        response = await fetchImpl(url, init);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          throw err;
        }
        throw new ApiClientError({
          status: 0,
          error: 'Network Error',
          code: 'NETWORK_ERROR',
          message: err instanceof Error ? err.message : 'Network request failed',
          endpointPath: endpoint.path,
          cause: err,
        });
      }

      if (response.status === 401 && config.onUnauthorized) {
        const retried = await config.onUnauthorized({
          endpoint,
          request: init,
          url,
        });
        if (retried) {
          response = retried;
        }
      }

      if (!response.ok) {
        throw await parseErrorResponse(response, endpoint.path);
      }

        const parsed = await parseSuccessResponse(response, endpoint, endpoint.path);
        return parsed as EndpointResponse<typeof endpoint>;
    },
  };
}
