import type { z } from 'zod';

type IsAbsentOrUnknown<T> = [T] extends [undefined]
  ? true
  : [unknown] extends [T]
    ? true
    : false;

type EndpointRequestMap<TReq> = TReq extends {
  params?: infer P;
  query?: infer Q;
  body?: infer B;
}
  ? {
      params: P extends z.ZodType ? z.infer<P> : undefined;
      query: Q extends z.ZodType ? z.infer<Q> : undefined;
      body: B extends z.ZodType ? z.infer<B> : undefined;
    }
  : {
      params: undefined;
      query: undefined;
      body: undefined;
    };

type AreAllKeysOptional<T> = T extends Record<string, unknown>
  ? keyof T extends never
    ? true
    : {
        [K in keyof T]-?: undefined extends T[K] ? never : K;
      }[keyof T] extends never
      ? true
      : false
  : false;

type RequiredSlot<K extends string, V> = IsAbsentOrUnknown<V> extends true
  ? { [P in K]?: never }
  : undefined extends V
    ? { [P in K]?: Exclude<V, undefined> }
    : AreAllKeysOptional<V> extends true
      ? { [P in K]?: V }
      : { [P in K]: V };

export interface ContractEndpointShape {
  method: string;
  path: string;
  pathTemplate?: string;
  requiresAuth: boolean;
  successStatus: number;
  contentType: 'application/json' | 'text/csv';
  request: {
    params?: z.ZodType;
    query?: z.ZodType;
    body?: z.ZodType;
  };
  response: z.ZodType;
  buildPath: (params?: Record<string, string>) => string;
}

export type EndpointRequestInput<TEndpoint extends ContractEndpointShape> =
  EndpointRequestMap<TEndpoint['request']> extends infer Slots
    ? Slots extends { params: infer P; query: infer Q; body: infer B }
      ? RequiredSlot<'params', P> &
          RequiredSlot<'query', Q> &
          RequiredSlot<'body', B> & { signal?: AbortSignal }
      : never
    : never;

type HasAnyRequiredSlot<TInput> = {
  [K in keyof TInput as undefined extends TInput[K] ? never : K]: TInput[K];
} extends Record<string, never>
  ? false
  : true;

export type RequestArgs<TEndpoint extends ContractEndpointShape> =
  HasAnyRequiredSlot<Omit<EndpointRequestInput<TEndpoint>, 'signal'>> extends true
    ? [input: EndpointRequestInput<TEndpoint>]
    : [input?: EndpointRequestInput<TEndpoint>];

export type EndpointResponse<TEndpoint extends ContractEndpointShape> = z.infer<
  TEndpoint['response']
>;
