import { nextReviewState } from './onboarding-lifecycle';

describe('onboarding lifecycle', () => {
  it('allows only approved review transitions', () => {
    expect(nextReviewState('SUBMITTED', 'START_REVIEW')).toBe('UNDER_REVIEW');
    expect(nextReviewState('UNDER_REVIEW', 'APPROVE')).toBe('APPROVED');
    expect(nextReviewState('UNDER_REVIEW', 'REQUEST_CORRECTION')).toBe('CORRECTION_REQUESTED');
    expect(nextReviewState('APPROVED', 'BLOCK')).toBe('BLOCKED');
  });

  it('rejects unsupported transitions', () => {
    expect(() => nextReviewState('DRAFT', 'APPROVE')).toThrow('INVALID_STATE_TRANSITION');
    expect(() => nextReviewState('SUBMITTED', 'APPROVE')).toThrow('INVALID_STATE_TRANSITION');
    expect(() => nextReviewState('REJECTED', 'START_REVIEW')).toThrow('INVALID_STATE_TRANSITION');
    expect(() => nextReviewState('BLOCKED', 'APPROVE')).toThrow('INVALID_STATE_TRANSITION');
    expect(() => nextReviewState('BLOCKED', 'BLOCK')).toThrow('INVALID_STATE_TRANSITION');
  });
});
