import { describe, expect, it } from 'vitest';
import { mapSpaceToRow } from './spaceListMapper';

const space = (editPlatformSettings: boolean, canDelete = false) => ({
  id: 's1',
  handle: 's1',
  url: '/space/alpha',
  status: 'ACTIVE' as const,
  about: { displayName: 'Alpha' },
  host: null,
  can: { delete: canDelete, editPlatformSettings },
});

describe('mapSpaceToRow — client-8 privilege gating', () => {
  it("follows the server's editPlatformSettings verdict", () => {
    expect(mapSpaceToRow(space(false)).canEditPlatformSettings).toBe(false);
    expect(mapSpaceToRow(space(true)).canEditPlatformSettings).toBe(true);
  });

  it("follows the server's delete verdict", () => {
    expect(mapSpaceToRow(space(false, true)).canDelete).toBe(true);
    expect(mapSpaceToRow(space(true)).canDelete).toBe(false);
  });
});
