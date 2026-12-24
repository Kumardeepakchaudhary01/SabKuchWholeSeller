import type { SellerLifecycleState } from './seller.types';

const SUBMITTABLE: SellerLifecycleState[] = ['DRAFT', 'CORRECTION_REQUESTED'];
const EDITABLE: SellerLifecycleState[] = ['DRAFT', 'CORRECTION_REQUESTED'];
export function isSellerOperationallyRestricted(state: string | null | undefined): boolean {
  return state === 'SUSPENDED' || state === 'BLOCKED';
}

export function assertOnboardingEditable(state: SellerLifecycleState): void {
  if (!EDITABLE.includes(state)) {
    throw new Error('ONBOARDING_NOT_EDITABLE');
  }
}

export function assertOnboardingSubmittable(state: SellerLifecycleState): void {
  if (!SUBMITTABLE.includes(state)) {
    throw new Error('ONBOARDING_NOT_SUBMITTABLE');
  }
}

export function nextReviewState(
  current: SellerLifecycleState,
  action: 'START_REVIEW' | 'APPROVE' | 'REJECT' | 'REQUEST_CORRECTION' | 'BLOCK',
): SellerLifecycleState {
  if (action === 'START_REVIEW' && current === 'SUBMITTED') {
    return 'UNDER_REVIEW';
  }
  if (action === 'APPROVE' && current === 'UNDER_REVIEW') {
    return 'APPROVED';
  }
  if (action === 'REJECT' && current === 'UNDER_REVIEW') {
    return 'REJECTED';
  }
  if (action === 'REQUEST_CORRECTION' && current === 'UNDER_REVIEW') {
    return 'CORRECTION_REQUESTED';
  }
  if (action === 'BLOCK' && (current === 'APPROVED' || current === 'UNDER_REVIEW')) {
    return 'BLOCKED';
  }
  throw new Error('INVALID_STATE_TRANSITION');
}
