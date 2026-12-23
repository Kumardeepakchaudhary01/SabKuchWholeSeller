export interface StructuredLogFields {
  service: string;
  environment: string;
  requestId?: string;
  correlationId?: string;
  traceId?: string;
  actorRef?: string;
  role?: string;
  tenantRef?: string;
  operation?: string;
  resourceRef?: string;
  result?: string;
  latencyMs?: number;
  errorCode?: string;
  providerRef?: string;
  eventId?: string;
  schemaVersion?: string;
}
