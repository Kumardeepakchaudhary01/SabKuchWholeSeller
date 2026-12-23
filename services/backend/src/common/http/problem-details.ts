export interface FieldError {
  field: string;
  code: string;
}

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  code: string;
  errorClass: string;
  retryable: boolean;
  fieldErrors: FieldError[];
  requestId: string;
  correlationId: string;
  traceId: string;
}

export interface SuccessEnvelope<T> {
  data: T;
  meta: {
    requestId: string;
    serverTime: string;
  };
}

export const PROBLEM_TYPE_BASE = 'https://api.example.invalid/problems';
