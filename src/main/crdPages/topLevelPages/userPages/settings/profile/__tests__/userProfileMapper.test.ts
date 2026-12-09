import { describe, expect, it } from 'vitest';
import { isValidUrlOrEmpty, mapUserToProfileFormValues, PHONE_REGEX } from '../userProfileMapper';

const link = (id: string, role: string, title: string | null, uri: string, description: string | null = null) => ({
  __typename: 'Link' as const,
  id,
  role,
  uri,
  title,
  description,
});

// The native User face as V2UserProfileTab returns it.
const baseUser = {
  __typename: 'User' as const,
  id: 'user-1',
  entityType: 'user',
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.test',
  phone: '+31201234567',
  skills: ['typescript', 'react'],
  keywords: ['math', 'cs'],
  about: {
    __typename: 'About' as const,
    displayName: 'Ada',
    tagline: 'Mathematician',
    description: 'I write **algorithms**.',
    location: { country: 'GB', city: 'London', postalCode: 'SW1' },
    avatar: [
      {
        __typename: 'AboutFacet' as const,
        namespace: 'profile',
        name: 'avatar',
        value: { file_id: 'file-avatar', alt: 'Ada' },
      },
    ],
  },
  links: [
    link('link-1', 'linkedin', 'LinkedIn', 'https://linkedin.com/in/ada'),
    link('link-2', 'github', 'GitHub', 'https://github.com/ada'),
    link('link-3', 'reference', 'Personal site', 'https://ada.example', 'Blog'),
  ],
};

describe('mapUserToProfileFormValues', () => {
  it('partitions the links into the social tiles (by role) and the other references', () => {
    const values = mapUserToProfileFormValues(baseUser);
    expect(values.recognizedReferences.linkedin).toEqual({
      id: 'link-1',
      name: 'linkedin',
      uri: 'https://linkedin.com/in/ada',
      description: '',
      recognized: true,
    });
    expect(values.recognizedReferences.github?.uri).toBe('https://github.com/ada');
    // Bluesky absent on the server → the tile is present in the form with an empty id + uri.
    expect(values.recognizedReferences.bsky).toMatchObject({ id: '', uri: '' });
    expect(values.references).toEqual([
      { id: 'link-3', name: 'Personal site', uri: 'https://ada.example', description: 'Blog', recognized: false },
    ]);
  });

  it('reads skills and keywords as whole label sets, with no tagset id', () => {
    const values = mapUserToProfileFormValues(baseUser);
    expect(values.skills).toEqual({ tags: ['typescript', 'react'] });
    expect(values.keywords).toEqual({ tags: ['math', 'cs'] });
  });

  it('reads the avatar from the profile.avatar facet, and an empty visual when there is none', () => {
    expect(mapUserToProfileFormValues(baseUser).avatar).toEqual({
      id: 'file-avatar',
      uri: '/api/files/file-avatar',
      altText: 'Ada',
    });
    const values = mapUserToProfileFormValues({ ...baseUser, about: { ...baseUser.about, avatar: [] } });
    expect(values.avatar).toEqual({ id: '', uri: null, altText: null });
  });

  it('reads the names, email, phone and location', () => {
    const values = mapUserToProfileFormValues(baseUser);
    expect(values).toMatchObject({
      profileId: 'user-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@example.test',
      city: 'London',
      country: 'GB',
      phone: '+31201234567',
    });
  });

  it('reads a refused email or a missing location as empty, never inventing a value', () => {
    const values = mapUserToProfileFormValues({
      ...baseUser,
      email: null,
      phone: null,
      about: { ...baseUser.about, location: null },
    });
    expect(values.email).toBe('');
    expect(values.city).toBe('');
    expect(values.country).toBe('');
  });
});

describe('PHONE_REGEX', () => {
  it('accepts the existing MUI-supported formats', () => {
    // Mirrors `src/domain/community/user/userForm/UserForm.tsx`:
    //   /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/im
    // Note: leading-country-code prefixes like "+1-" are NOT supported by
    // the existing MUI regex; we deliberately preserve that behavior.
    expect(PHONE_REGEX.test('555.123.4567')).toBe(true);
    expect(PHONE_REGEX.test('5551234567')).toBe(true);
    expect(PHONE_REGEX.test('(555) 123-4567')).toBe(true);
    expect(PHONE_REGEX.test('+5551234567')).toBe(true);
  });

  it('rejects malformed phones', () => {
    expect(PHONE_REGEX.test('hello')).toBe(false);
    expect(PHONE_REGEX.test('123')).toBe(false);
    // Country-code prefix not supported (parity with current MUI):
    expect(PHONE_REGEX.test('+1-555-123-4567')).toBe(false);
  });
});

describe('isValidUrlOrEmpty', () => {
  it('accepts empty strings (optional refs)', () => {
    expect(isValidUrlOrEmpty('')).toBe(true);
  });

  it('accepts well-formed URLs', () => {
    expect(isValidUrlOrEmpty('https://example.com')).toBe(true);
    expect(isValidUrlOrEmpty('http://example.com/path?q=1')).toBe(true);
  });

  it('rejects malformed strings', () => {
    expect(isValidUrlOrEmpty('not a url')).toBe(false);
    expect(isValidUrlOrEmpty('://broken')).toBe(false);
  });
});
