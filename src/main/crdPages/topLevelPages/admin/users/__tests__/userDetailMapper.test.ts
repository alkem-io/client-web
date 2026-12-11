import { describe, expect, it } from 'vitest';
import { type AdminUserNode, mapUserToFormValues, toAdminUserSave } from '../userDetailMapper';

const user = {
  __typename: 'User',
  id: 'user-1',
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@alkem.io',
  phone: null,
  about: {
    __typename: 'About',
    displayName: 'Ada Lovelace',
    tagline: '',
    description: '',
    location: {
      city: 'London',
      country: 'GB',
      addressLine1: '12 Square',
      postalCode: 'N1',
      geoLocation: { latitude: 51.5, longitude: -0.1 },
      lat: 51.5,
      lng: -0.1,
    },
  },
  links: [],
} as unknown as AdminUserNode;

describe('toAdminUserSave', () => {
  it('sends only city and country when the stored location holds more', () => {
    const seed = mapUserToFormValues(user);
    expect(toAdminUserSave(user, seed, { ...seed, city: 'Paris' }).about).toEqual({
      location: { city: 'Paris', country: 'GB' },
    });
  });

  it('sends no location when city and country are unchanged', () => {
    const seed = mapUserToFormValues(user);
    expect(toAdminUserSave(user, seed, seed).about).toBeUndefined();
  });
});
