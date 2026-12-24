import { AdminShell } from '../../components/AdminShell';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LoadingState, SkeletonBlock } from '../../components/LoadingState';

/**
 * DEVELOPMENT FIXTURE — shell primitive preview.
 * This page exists so M7 can verify loading, empty and error primitives in a
 * real browser. It is not an operational dashboard and does not load business data.
 */
export default function AdminShellStatesPage() {
  return (
    <AdminShell>
      <p className="sk-fixture-banner">
        DEVELOPMENT FIXTURE — shell primitive preview, not operational data
      </p>
      <LoadingState label="Loading overview" />
      <SkeletonBlock />
      <EmptyState
        heading="No queue items"
        description="Operational queues will appear after their backend contracts exist."
      />
      <ErrorState retrySafe={false} />
    </AdminShell>
  );
}
