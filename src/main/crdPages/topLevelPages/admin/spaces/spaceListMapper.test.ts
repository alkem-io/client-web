import { describe, expect, it } from 'vitest';
import { mapSpaceToRow } from './spaceListMapper';

const space = (privileges: string[], canDelete = false) => ({
  id: 's1',
  handle: 's1',
  url: '/space/alpha',
  status: 'ACTIVE' as const,
  about: { displayName: 'Alpha' },
  host: null,
  can: { delete: canDelete, privileges },
});

describe('mapSpaceToRow — client-8 privilege gating', () => {
  it('withholds canEditPlatformSettings on Update alone', () => {
    expect(mapSpaceToRow(space(['UPDATE'])).canEditPlatformSettings).toBe(false);
  });

  it('grants canEditPlatformSettings on AccountLicenseManage', () => {
    expect(mapSpaceToRow(space(['ACCOUNT_LICENSE_MANAGE'])).canEditPlatformSettings).toBe(true);
  });

  it("follows the server's delete verdict", () => {
    expect(mapSpaceToRow(space([], true)).canDelete).toBe(true);
    expect(mapSpaceToRow(space(['READ'])).canDelete).toBe(false);
  });
});
