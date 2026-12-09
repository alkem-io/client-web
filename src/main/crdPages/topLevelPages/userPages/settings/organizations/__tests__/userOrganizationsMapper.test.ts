import { describe, expect, it } from 'vitest';
import { filterOrganizations } from '../userOrganizationsMapper';

// mapUserOrganizations is tested on the native read shape in CrdUserOrganizationsTab.test.tsx.
describe('filterOrganizations', () => {
  const rows = [
    {
      id: 'a',
      displayName: 'Alkemio Innovation Lab',
      color: '#000',
      role: 'Admin' as const,
      heldRoles: ['admin'],
      canDisassociate: false,
      verified: true,
      profileUrl: '',
      location: 'Amsterdam, Netherlands',
    },
    {
      id: 'b',
      displayName: 'Green Future Foundation',
      color: '#000',
      role: 'Associate' as const,
      heldRoles: ['associate'],
      canDisassociate: true,
      verified: true,
      profileUrl: '',
      location: 'Berlin, Germany',
    },
  ];

  it('matches case-insensitive substring on displayName', () => {
    expect(filterOrganizations(rows, 'alkemio').map(r => r.id)).toEqual(['a']);
  });

  it('matches case-insensitive substring on location too', () => {
    expect(filterOrganizations(rows, 'berlin').map(r => r.id)).toEqual(['b']);
  });

  it('returns the entire list when search is empty / whitespace', () => {
    expect(filterOrganizations(rows, '').length).toBe(2);
    expect(filterOrganizations(rows, '   ').length).toBe(2);
  });
});
