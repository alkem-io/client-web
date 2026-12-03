import { describe, expect, it } from 'vitest';
import { type CalloutFormValues, EMPTY_CALLOUT_FORM_VALUES } from '@/main/crdPages/space/hooks/useCrdCalloutForm';
import { calloutSelectionWrites } from './calloutSelectionWrites';

const values = (overrides: Partial<CalloutFormValues>): CalloutFormValues => ({
  ...EMPTY_CALLOUT_FORM_VALUES,
  framingChip: 'contributors',
  ...overrides,
});

describe('calloutSelectionWrites', () => {
  it('writes the mode and the ordered item references when the selection changed', () => {
    const initial = values({});
    expect(
      calloutSelectionWrites('post-1', values({ selectionMode: 'custom', selectedIds: ['b', 'a'] }), initial)
    ).toEqual({
      settings: { selection: { mode: 'custom' } },
      references: { owner: 'post-1', role: 'item', targets: ['b', 'a'] },
    });
  });

  it('a spaces post back to auto writes only its mode, keeping the items the editor cannot see', () => {
    const initial = values({ framingChip: 'spaces', selectionMode: 'custom', selectedIds: ['s1'] });
    expect(calloutSelectionWrites('post-1', { ...initial, selectionMode: 'auto' }, initial)).toEqual({
      settings: { selection: { mode: 'auto' } },
      references: undefined,
    });
  });

  it('writes nothing for an unchanged selection, another framing or a changed framing', () => {
    const initial = values({ selectionMode: 'custom', selectedIds: ['a'] });
    expect(calloutSelectionWrites('post-1', { ...initial }, initial)).toBeUndefined();
    const poll = values({ framingChip: 'poll' });
    expect(calloutSelectionWrites('post-1', { ...poll, selectionMode: 'custom' }, poll)).toBeUndefined();
    expect(calloutSelectionWrites('post-1', { ...initial, framingChip: 'spaces' }, initial)).toBeUndefined();
  });
});
