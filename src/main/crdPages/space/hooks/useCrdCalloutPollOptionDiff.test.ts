import { describe, expect, it, vi } from 'vitest';
import {
  addedSentinel,
  applyPollOptionDiff,
  diffPollOptions,
  isAddedSentinel,
  parseAddedSentinel,
} from './useCrdCalloutPollOptionDiff';

describe('diffPollOptions', () => {
  it('no changes → empty diff', () => {
    const before = [
      { id: '1', text: 'A' },
      { id: '2', text: 'B' },
    ];
    const after = [
      { id: '1', text: 'A' },
      { id: '2', text: 'B' },
    ];
    const diff = diffPollOptions(before, after);
    expect(diff).toEqual({ toAdd: [], toRemove: [], toUpdate: [], orderedIds: [] });
  });

  it('detects new options', () => {
    const before = [{ id: '1', text: 'A' }];
    const after = [{ id: '1', text: 'A' }, { text: 'B' }];
    const diff = diffPollOptions(before, after);
    expect(diff.toAdd).toEqual([{ index: 1, text: 'B' }]);
    expect(diff.toRemove).toEqual([]);
    expect(diff.toUpdate).toEqual([]);
    expect(diff.orderedIds).toEqual(['1', addedSentinel(1)]);
  });

  it('drops empty new options from the add list', () => {
    const before = [{ id: '1', text: 'A' }];
    const after = [{ id: '1', text: 'A' }, { text: '   ' }];
    const diff = diffPollOptions(before, after);
    expect(diff.toAdd).toEqual([]);
    expect(diff.orderedIds).toEqual([]);
  });

  it('detects removed options', () => {
    const before = [
      { id: '1', text: 'A' },
      { id: '2', text: 'B' },
    ];
    const after = [{ id: '2', text: 'B' }];
    const diff = diffPollOptions(before, after);
    expect(diff.toRemove).toEqual(['1']);
    expect(diff.orderedIds).toEqual([]);
  });

  it('detects updated text for existing options', () => {
    const before = [
      { id: '1', text: 'Old' },
      { id: '2', text: 'B' },
    ];
    const after = [
      { id: '1', text: 'New' },
      { id: '2', text: 'B' },
    ];
    const diff = diffPollOptions(before, after);
    expect(diff.toUpdate).toEqual([{ id: '1', text: 'New' }]);
  });

  it('detects reorder of existing options', () => {
    const before = [
      { id: '1', text: 'A' },
      { id: '2', text: 'B' },
      { id: '3', text: 'C' },
    ];
    const after = [
      { id: '3', text: 'C' },
      { id: '1', text: 'A' },
      { id: '2', text: 'B' },
    ];
    const diff = diffPollOptions(before, after);
    expect(diff.orderedIds).toEqual(['3', '1', '2']);
  });

  it('combines add + remove + update + reorder', () => {
    const before = [
      { id: '1', text: 'A' },
      { id: '2', text: 'B' },
      { id: '3', text: 'C' },
    ];
    const after = [{ id: '3', text: 'C' }, { text: 'D' }, { id: '1', text: 'A-updated' }];
    const diff = diffPollOptions(before, after);
    expect(diff.toAdd).toEqual([{ index: 1, text: 'D' }]);
    expect(diff.toRemove).toEqual(['2']);
    expect(diff.toUpdate).toEqual([{ id: '1', text: 'A-updated' }]);
    expect(diff.orderedIds).toEqual(['3', addedSentinel(1), '1']);
  });
});

describe('sentinel helpers', () => {
  it('addedSentinel / isAddedSentinel / parseAddedSentinel roundtrip', () => {
    const s = addedSentinel(7);
    expect(isAddedSentinel(s)).toBe(true);
    expect(parseAddedSentinel(s)).toBe(7);
  });

  it('real ids are not mistaken for sentinels', () => {
    expect(isAddedSentinel('abc-123')).toBe(false);
    expect(parseAddedSentinel('abc-123')).toBeUndefined();
  });
});

const savedPost = (options: { id: string; value: string }[]) => ({
  data: { updatePollOptions: { id: 'poll-1', content: { options } } },
});

describe('applyPollOptionDiff', () => {
  const before = [
    { id: '1', text: 'A' },
    { id: '2', text: 'B' },
    { id: '3', text: 'C' },
  ];
  const apply = async (after: { id?: string; text: string }[]) => {
    const updateOptions = vi.fn().mockResolvedValue(savedPost([]));
    await applyPollOptionDiff({ updateOptions }, before, after);
    return updateOptions;
  };

  it('writes nothing when the options are unchanged', async () => {
    const updateOptions = await apply(before);
    expect(updateOptions).not.toHaveBeenCalled();
  });

  it('a renamed option keeps its id with the new value', async () => {
    const updateOptions = await apply([{ id: '1', text: 'A-updated' }, before[1], before[2]]);
    expect(updateOptions).toHaveBeenCalledWith([
      { id: '1', value: 'A-updated' },
      { id: '2', value: 'B' },
      { id: '3', value: 'C' },
    ]);
  });

  it('a removed option is left out of the list', async () => {
    const updateOptions = await apply([before[1], before[2]]);
    expect(updateOptions).toHaveBeenCalledWith([
      { id: '2', value: 'B' },
      { id: '3', value: 'C' },
    ]);
  });

  it('a reorder is the list order', async () => {
    const updateOptions = await apply([before[2], before[0], before[1]]);
    expect(updateOptions).toHaveBeenCalledWith([
      { id: '3', value: 'C' },
      { id: '1', value: 'A' },
      { id: '2', value: 'B' },
    ]);
  });

  it('add + remove + update + reorder is ONE write of the final list: new rows without an id, empty rows skipped', async () => {
    const updateOptions = await apply([before[2], { text: 'D' }, { text: '   ' }, { id: '1', text: 'A-updated' }]);
    expect(updateOptions).toHaveBeenCalledTimes(1);
    expect(updateOptions).toHaveBeenCalledWith([
      { id: '3', value: 'C' },
      { value: 'D' },
      { id: '1', value: 'A-updated' },
    ]);
  });
});

describe('applyPollOptionDiff failure', () => {
  it('a failed write rejects and leaves the poll as it was for the retry', async () => {
    const updateOptions = vi.fn().mockRejectedValue(new Error('update failed'));

    await expect(
      applyPollOptionDiff(
        { updateOptions },
        [
          { id: '1', text: 'A' },
          { id: '2', text: 'B' },
        ],
        [{ id: '1', text: 'A2' }, { text: 'C' }]
      )
    ).rejects.toThrow('update failed');

    expect(updateOptions).toHaveBeenCalledOnce();
  });
});
