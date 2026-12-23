export interface RequestContext {
  requestId: string;
  correlationId: string;
  traceId: string;
}

export const REQUEST_CONTEXT_KEY = 'sabkuchRequestContext';
