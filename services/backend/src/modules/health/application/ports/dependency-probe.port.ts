export type DependencyStatus = 'up' | 'down' | 'degraded';

export interface DependencyProbeResult {
  name: string;
  status: DependencyStatus;
  critical: boolean;
}

export interface DependencyProbe {
  readonly name: string;
  readonly critical: boolean;
  check(): Promise<DependencyProbeResult>;
}

export const DEPENDENCY_PROBES = Symbol('DEPENDENCY_PROBES');
