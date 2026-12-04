import { describe, expect, it } from 'vitest';
import { ACTIVE_SELECTION_LIMIT, additionCost, daysRemaining, EXTRA_SELECTION_COST, FREE_SELECTION_LIMIT, isSelectionActive, REPLACEMENT_COST, replacementCost, SELECTION_DAYS } from '@/lib/selection-rules';

describe('selection business rules', () => {
  it('makes the first two selections free', () => {
    expect(FREE_SELECTION_LIMIT).toBe(2);
    expect(additionCost(0, 0)).toBe(0);
    expect(additionCost(1, 1)).toBe(0);
  });
  it('allows at most five active selections', () => expect(ACTIVE_SELECTION_LIMIT).toBe(5));
  it('charges exactly 1 credit for a replacement', () => {
    expect(REPLACEMENT_COST).toBe(1);
    expect(replacementCost()).toBe(1);
  });
  it('charges exactly 3 credits for each extra active slot', () => {
    expect(EXTRA_SELECTION_COST).toBe(3);
    expect(additionCost(2, 2)).toBe(3);
    expect(additionCost(10, 4)).toBe(3);
  });
  it('charges 1 for a new selection after the two free ones are used', () => {
    expect(additionCost(2, 1)).toBe(1);
  });
  it('uses a 90-day default lifespan', () => expect(SELECTION_DAYS).toBe(90));
  it('excludes a selection at its exact expiry', () => {
    const expiry = '2026-11-13T12:00:00Z';
    expect(isSelectionActive({ app_type: 'love', expires_at: expiry }, Date.parse(expiry) - 1)).toBe(true);
    expect(isSelectionActive({ app_type: 'love', expires_at: expiry }, Date.parse(expiry))).toBe(false);
  });
  it('calculates remaining whole days from the stored expiry', () => {
    expect(daysRemaining('2026-11-15T12:00:00Z', Date.parse('2026-11-13T12:00:00Z'))).toBe(2);
  });
});
