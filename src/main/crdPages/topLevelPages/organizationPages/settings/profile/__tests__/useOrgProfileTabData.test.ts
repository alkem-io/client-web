import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EMAIL_REGEX, isValidUrlOrEmpty } from '../orgProfileMapper';

// ─── Apollo hook mocks ────────────────────────────────────────────────────

vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));

const mockRefetch = vi.fn();
const mockUpdateOrganization = vi.fn();
const mockUpsertLink = vi.fn();
const mockDeleteReference = vi.fn();
const mockSetLabels = vi.fn();
const mockRequestUpload = vi.fn();
const mockMutationOptions: Record<string, unknown> = {};

let mockOrgData: ReturnType<typeof dataFor> | undefined;

function dataFor(node: ReturnType<typeof baseOrgShape> | null = baseOrgShape()) {
  return {
    node,
    config: {
      storage: { maxFileSize: 1_000_000, allowedMime: ['image/png'] },
      visualConstraints: [{ name: 'avatar', aspectRatio: 1, maxWidth: 400 }],
    },
  };
}

function baseOrgShape() {
  return {
    __typename: 'Organization',
    id: 'org-1',
    handle: 'alkemio',
    contactEmail: 'hello@alkemio.test',
    domain: 'alkemio.test',
    legalName: 'Alkemio Foundation',
    website: 'https://alkemio.test',
    verification: 'NOT_VERIFIED',
    tags: ['governance', 'open-source'],
    capabilities: ['research', 'facilitation'],
    can: { privileges: ['UPDATE', 'FILE_UPLOAD'] },
    about: {
      displayName: 'Alkemio',
      tagline: 'Open collaboration',
      description: 'About Alkemio',
      location: { country: 'NL', city: 'Amsterdam' },
      avatar: [{ namespace: 'profile', name: 'avatar', value: { file_id: 'avatar-original' } }],
    },
    links: [
      {
        id: 'ref-1',
        role: 'linkedin',
        title: 'LinkedIn',
        uri: 'https://linkedin.com/company/alkemio',
        description: '',
      },
      {
        id: 'ref-2',
        role: 'reference',
        title: 'Annual report',
        uri: 'https://alkemio.test/report',
        description: 'PDF',
      },
    ],
  };
}

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2OrganizationProfileTabQuery: () => ({
    data: mockOrgData,
    loading: false,
    error: undefined,
    refetch: mockRefetch,
  }),
  useV2UpdateUserProfileMutation: (options: unknown) => {
    mockMutationOptions.updateOrganization = options;
    return [mockUpdateOrganization, { loading: false }];
  },
  useV2UserProfileUpsertLinkMutation: (options: unknown) => {
    mockMutationOptions.upsertLink = options;
    return [mockUpsertLink, { loading: false }];
  },
  useV2UserProfileDeleteLinkMutation: (options: unknown) => {
    mockMutationOptions.deleteReference = options;
    return [mockDeleteReference, { loading: false }];
  },
  useV2UserProfileSetLabelsMutation: (options: unknown) => {
    mockMutationOptions.setLabels = options;
    return [mockSetLabels, { loading: false }];
  },
  useRequestVisualUploadMutation: () => [mockRequestUpload, { loading: false }],
}));

// Import AFTER the mock so the hook captures the mocked module.
import useOrgProfileTabData from '../useOrgProfileTabData';

// ─── Lifecycle ────────────────────────────────────────────────────────────

beforeEach(() => {
  mockOrgData = dataFor();
  mockRefetch.mockReset().mockResolvedValue({ data: dataFor() });
  mockUpdateOrganization.mockReset().mockResolvedValue({ data: {} });
  mockUpsertLink.mockReset().mockResolvedValue({ data: {} });
  mockDeleteReference.mockReset().mockResolvedValue({ data: {} });
  mockSetLabels.mockReset().mockResolvedValue({ data: {} });
  mockRequestUpload.mockReset().mockResolvedValue({
    data: {
      requestUpload: { url: 'https://uploads.test/put', token: 'test-ticket' },
    },
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

// ─── Tests ────────────────────────────────────────────────────────────────

describe('useOrgProfileTabData — initial state', () => {
  it('seeds the local buffer from the organization query', () => {
    const { result } = renderHook(() => useOrgProfileTabData('org-1'));
    expect(result.current.values?.displayName).toBe('Alkemio');
    expect(result.current.values?.contactEmail).toBe('hello@alkemio.test');
    expect(result.current.values?.domain).toBe('alkemio.test');
    expect(result.current.unsaved.count).toBe(0);
  });

  it('reads the distinct native Keywords and Capabilities sets', () => {
    const { result } = renderHook(() => useOrgProfileTabData('org-1'));
    expect(result.current.values?.keywords).toEqual({ tags: ['governance', 'open-source'] });
    expect(result.current.values?.capabilities).toEqual({
      tags: ['research', 'facilitation'],
    });
  });

  it('returns null values when organizationId is undefined', () => {
    mockOrgData = dataFor(null);
    const { result } = renderHook(() => useOrgProfileTabData(undefined));
    expect(result.current.values).toBeNull();
  });
});

describe('useOrgProfileTabData — unsaved changes', () => {
  it('counts one change per changed field across Identity, About and Contact & Legal', () => {
    const { result } = renderHook(() => useOrgProfileTabData('org-1'));
    act(() => result.current.onChange({ tagline: 'New tagline', city: 'Utrecht', domain: 'alkemio.org' }));
    expect(result.current.unsaved.count).toBe(3);
  });

  it('cannot save with an empty Display Name, a malformed contact email or website', () => {
    const { result } = renderHook(() => useOrgProfileTabData('org-1'));
    expect(result.current.unsaved.canSave).toBe(true);

    act(() => result.current.onChange({ displayName: '' }));
    expect(result.current.unsaved.canSave).toBe(false);

    act(() => result.current.onChange({ displayName: 'Alkemio', contactEmail: 'press.alkemio.test' }));
    expect(result.current.unsaved.canSave).toBe(false);

    act(() => result.current.onChange({ contactEmail: 'press@alkemio.test', website: 'alkemio test' }));
    expect(result.current.unsaved.canSave).toBe(false);
  });

  it('reset puts every field back to its saved value', () => {
    const { result } = renderHook(() => useOrgProfileTabData('org-1'));
    act(() => result.current.onChange({ legalEntityName: 'Other', keywords: { tags: [] } }));
    act(() => result.current.unsaved.reset());
    expect(result.current.values?.legalEntityName).toBe('Alkemio Foundation');
    expect(result.current.unsaved.count).toBe(0);
  });

  it('reset increments resetGeneration', () => {
    const { result } = renderHook(() => useOrgProfileTabData('org-1'));
    const before = result.current.resetGeneration;
    act(() => result.current.unsaved.reset());
    expect(result.current.resetGeneration).toBe(before + 1);
    act(() => result.current.unsaved.reset());
    expect(result.current.resetGeneration).toBe(before + 2);
  });
});

describe('useOrgProfileTabData — saveAll', () => {
  it('shows its own save failure, so its save mutations opt out of the global error handler', () => {
    renderHook(() => useOrgProfileTabData('org-1'));
    const ownErrorHandling = { context: { skipGlobalErrorHandler: true } };
    expect(mockMutationOptions).toEqual({
      updateOrganization: ownErrorHandling,
      upsertLink: ownErrorHandling,
      deleteReference: ownErrorHandling,
      setLabels: ownErrorHandling,
    });
  });

  it('sends organization and profile fields in one native updateActor call', async () => {
    const { result } = renderHook(() => useOrgProfileTabData('org-1'));
    act(() =>
      result.current.onChange({
        displayName: 'Alkemio B.V.',
        contactEmail: 'press@alkemio.test',
        domain: 'alkemio.org',
      })
    );

    let ok = false;
    await act(async () => {
      ok = await result.current.unsaved.saveAll();
    });

    expect(ok).toBe(true);
    expect(mockUpdateOrganization).toHaveBeenCalledTimes(1);
    expect(mockUpdateOrganization).toHaveBeenCalledWith({
      variables: {
        id: 'org-1',
        fields: { contactEmail: 'press@alkemio.test', domain: 'alkemio.org' },
        about: { displayName: 'Alkemio B.V.' },
      },
    });
  });

  it('sends only city and country when the stored location holds more', async () => {
    const org = baseOrgShape();
    const location = {
      country: 'NL',
      city: 'Amsterdam',
      addressLine1: 'Dam 1',
      postalCode: '1012',
      geoLocation: { latitude: 52.37, longitude: 4.89 },
      lat: 52.37,
      lng: 4.89,
    };
    mockOrgData = dataFor({ ...org, about: { ...org.about, location } });
    const { result } = renderHook(() => useOrgProfileTabData('org-1'));
    act(() => result.current.onChange({ city: 'Utrecht' }));

    let ok = false;
    await act(async () => {
      ok = await result.current.unsaved.saveAll();
    });

    expect(ok).toBe(true);
    expect(mockUpdateOrganization).toHaveBeenCalledTimes(1);
    expect(mockUpdateOrganization.mock.calls[0][0].variables.about).toEqual({
      location: { city: 'Utrecht', country: 'NL' },
    });
  });

  it('keeps the typed values and reports the error when the update fails', async () => {
    mockUpdateOrganization.mockRejectedValueOnce(new Error('Server says no'));
    const { result } = renderHook(() => useOrgProfileTabData('org-1'));
    act(() => result.current.onChange({ website: 'https://alkemio.org' }));

    let ok = true;
    await act(async () => {
      ok = await result.current.unsaved.saveAll();
    });

    expect(ok).toBe(false);
    expect(result.current.unsaved.error).toBe('Server says no');
    expect(result.current.values?.website).toBe('https://alkemio.org');
    expect(result.current.unsaved.count).toBe(1);
  });

  it('patches only the changed tagset, leaving the other one alone', async () => {
    const { result } = renderHook(() => useOrgProfileTabData('org-1'));
    act(() => result.current.onChange({ capabilities: { tags: ['research'] } }));

    await act(async () => {
      await result.current.unsaved.saveAll();
    });

    expect(mockSetLabels).toHaveBeenCalledWith({
      variables: { entity: 'org-1', name: 'capabilities', values: ['research'] },
    });
    expect(mockUpdateOrganization).not.toHaveBeenCalled();
  });

  it('lazy-creates the Capabilities tagset when the profile has none', async () => {
    mockOrgData = dataFor({ ...baseOrgShape(), capabilities: [] });
    const { result } = renderHook(() => useOrgProfileTabData('org-1'));
    act(() => result.current.onChange({ capabilities: { tags: ['training'] } }));

    await act(async () => {
      await result.current.unsaved.saveAll();
    });

    expect(mockSetLabels).toHaveBeenCalledWith({
      variables: { entity: 'org-1', name: 'capabilities', values: ['training'] },
    });
    expect(mockUpdateOrganization).not.toHaveBeenCalled();
  });

  it('reports the Save as failed when the refresh afterwards fails, so a retry cannot create the references twice', async () => {
    mockRefetch.mockRejectedValueOnce(new Error('Network down'));
    const { result } = renderHook(() => useOrgProfileTabData('org-1'));
    act(() => result.current.onReferencesChange([{ name: 'Blog', uri: 'https://blog.test', description: '' }]));

    let ok = true;
    await act(async () => {
      ok = await result.current.unsaved.saveAll();
    });

    expect(mockUpsertLink).toHaveBeenCalledTimes(1);
    expect(ok).toBe(false);
    expect(result.current.unsaved.error).toBe('Network down');
    expect(result.current.unsaved.canSave).toBe(false);
  });

  it('patches edited references and creates and deletes the others', async () => {
    const { result } = renderHook(() => useOrgProfileTabData('org-1'));
    act(() => {
      result.current.onUpdateRecognizedReference('linkedin', 'https://linkedin.com/company/alkemio-io');
      result.current.onReferencesChange([{ name: 'Press kit', uri: 'https://alkemio.test/press', description: '' }]);
    });

    await act(async () => {
      await result.current.unsaved.saveAll();
    });

    expect(mockUpsertLink).toHaveBeenNthCalledWith(1, {
      variables: {
        owner: 'org-1',
        id: 'ref-1',
        role: 'linkedin',
        title: 'LinkedIn',
        uri: 'https://linkedin.com/company/alkemio-io',
        description: '',
        file: undefined,
      },
    });
    expect(mockUpsertLink).toHaveBeenNthCalledWith(2, {
      variables: {
        owner: 'org-1',
        id: undefined,
        role: 'reference',
        title: 'Press kit',
        uri: 'https://alkemio.test/press',
        description: '',
        file: undefined,
      },
    });
    expect(mockDeleteReference).toHaveBeenCalledWith({ variables: { id: 'ref-2' } });
  });
});

describe('useOrgProfileTabData — logo upload (FR-093, crop-then-commit)', () => {
  it('opens the crop dialog without requesting a ticket', () => {
    const { result } = renderHook(() => useOrgProfileTabData('org-1'));

    const file = new File(['logo-bytes'], 'logo.png', { type: 'image/png' });
    act(() => result.current.onUploadAvatar(file));

    expect(result.current.pendingAvatarCrop?.file).toBe(file);
    expect(result.current.pendingAvatarCrop?.config.aspectRatio).toBeGreaterThan(0);
    expect(mockRequestUpload).not.toHaveBeenCalled();
  });

  it('cancel clears pendingAvatarCrop and fires no upload', () => {
    const { result } = renderHook(() => useOrgProfileTabData('org-1'));

    const file = new File(['logo-bytes'], 'logo.png', { type: 'image/png' });
    act(() => result.current.onUploadAvatar(file));
    act(() => result.current.onAvatarCropCancel());

    expect(result.current.pendingAvatarCrop).toBeNull();
    expect(mockRequestUpload).not.toHaveBeenCalled();
  });

  it('crop save puts the cropped file using the native avatar ticket and reads back the slot', async () => {
    const { result } = renderHook(() => useOrgProfileTabData('org-1'));

    const original = new File(['logo-bytes'], 'logo.png', { type: 'image/png' });
    act(() => result.current.onUploadAvatar(original));

    const cropped = new File(['cropped-bytes'], 'logo.png', { type: 'image/png' });
    const fetchUpload = vi.fn().mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal('fetch', fetchUpload);
    const fresh = baseOrgShape();
    fresh.about.avatar[0].value = { file_id: 'avatar-replacement' };
    mockRefetch.mockResolvedValueOnce({ data: dataFor(fresh) });
    await act(async () => {
      result.current.onAvatarCropComplete(cropped, 'Org logo');
      await waitFor(() => expect(result.current.uploadingAvatar).toBe(false));
    });

    expect(result.current.pendingAvatarCrop).toBeNull();
    expect(mockRequestUpload).toHaveBeenCalledWith({
      variables: {
        owner: 'org-1',
        mime: 'image/png',
        size: cropped.size,
        destination: 'avatar',
        displayName: 'logo.png',
        alt: 'Org logo',
      },
    });
    expect(fetchUpload).toHaveBeenCalledWith(
      'https://uploads.test/put',
      expect.objectContaining({ method: 'PUT', body: cropped })
    );
    expect(result.current.values?.avatar.uri).toBe('/api/files/avatar-replacement');
  });
});

// ─── Format validators (pure helpers from orgProfileMapper) ───────────────

describe('orgProfileMapper — EMAIL_REGEX', () => {
  it('accepts a typical address', () => {
    expect(EMAIL_REGEX.test('press@alkemio.test')).toBe(true);
  });

  it('rejects a value without `@`', () => {
    expect(EMAIL_REGEX.test('press.alkemio.test')).toBe(false);
  });

  it('rejects a value without a TLD', () => {
    expect(EMAIL_REGEX.test('press@alkemio')).toBe(false);
  });

  it('rejects a value with embedded whitespace', () => {
    expect(EMAIL_REGEX.test('press @alkemio.test')).toBe(false);
  });
});

describe('orgProfileMapper — isValidUrlOrEmpty', () => {
  it('accepts an empty string (Website is optional)', () => {
    expect(isValidUrlOrEmpty('')).toBe(true);
  });

  it('accepts a fully-qualified https URL', () => {
    expect(isValidUrlOrEmpty('https://alkemio.test/about')).toBe(true);
  });

  it('rejects a domain-only value (the section requires a protocol)', () => {
    expect(isValidUrlOrEmpty('alkemio.test')).toBe(false);
  });

  it('rejects a value with embedded whitespace', () => {
    expect(isValidUrlOrEmpty('https://alkemio test')).toBe(false);
  });
});
