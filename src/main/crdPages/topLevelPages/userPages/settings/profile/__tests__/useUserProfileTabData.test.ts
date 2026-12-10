import { ApolloError } from '@apollo/client';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { exists: () => false } }),
}));

// ─── Native hook mocks ────────────────────────────────────────────────────

const mockRefetch = vi.fn();
const mockUpdateProfile = vi.fn();
const mockUpsertLink = vi.fn();
const mockDeleteLink = vi.fn();
const mockSetLabels = vi.fn();
const mockRequestUpload = vi.fn();
const mockHandleError = vi.fn();
const mockNotify = vi.fn();

type Face = ReturnType<typeof baseUser>;
let mockData: { node: Face | null; config: typeof config } | undefined;

const config = {
  __typename: 'Config' as const,
  storage: {
    __typename: 'StorageLimits' as const,
    maxFileSize: 15728640,
    allowedMime: ['application/pdf', 'image/png'],
  },
  visualConstraints: [
    {
      __typename: 'VisualConstraint' as const,
      name: 'avatar',
      minWidth: 190,
      maxWidth: 410,
      minHeight: 190,
      maxHeight: 410,
      aspectRatio: 1,
    },
  ],
};

// The native User face as V2UserProfileTab returns it (the importer's link roles and location object).
function baseUser() {
  return {
    __typename: 'User' as const,
    id: 'user-1',
    entityType: 'user',
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'ada@example.test' as string | null,
    phone: null as string | null,
    skills: ['typescript', 'react'],
    keywords: ['math', 'cs'],
    about: {
      __typename: 'About' as const,
      displayName: 'Ada',
      tagline: 'Mathematician',
      description: 'Bio',
      location: { city: 'London', country: 'GB', addressLine1: '12 Square', postalCode: 'SW1' },
      avatar: [
        {
          __typename: 'AboutFacet' as const,
          namespace: 'profile',
          name: 'avatar',
          value: { file_id: 'file-avatar', alt: null },
        },
      ],
    },
    links: [
      {
        __typename: 'Link' as const,
        id: 'link-1',
        role: 'linkedin',
        uri: 'https://linkedin.com/in/ada',
        title: 'LinkedIn',
        description: null,
      },
      {
        __typename: 'Link' as const,
        id: 'link-2',
        role: 'reference',
        uri: 'https://ada.example',
        title: 'Personal',
        description: 'Blog',
      },
    ],
  };
}

const reply = (node: Face | null = baseUser()) => ({ node, config });

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2UserProfileTabQuery: () => ({ data: mockData, loading: false, error: undefined, refetch: mockRefetch }),
  useV2UpdateUserProfileMutation: () => [mockUpdateProfile, { loading: false }],
  useV2UserProfileUpsertLinkMutation: () => [mockUpsertLink, { loading: false }],
  useV2UserProfileDeleteLinkMutation: () => [mockDeleteLink, { loading: false }],
  useV2UserProfileSetLabelsMutation: () => [mockSetLabels, { loading: false }],
  useRequestVisualUploadMutation: () => [mockRequestUpload, { loading: false }],
}));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/hooks/useApolloErrorHandler')>()),
  useApolloErrorHandler: () => mockHandleError,
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => mockNotify }));
// The legacy client is never used by the tab.
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useUserQuery: () => {
    throw new Error('Unserved query');
  },
  useUpdateUserMutation: () => {
    throw new Error('Unserved mutation');
  },
}));

// Import AFTER the mock so the hook captures the mocked module.
import useUserProfileTabData from '../useUserProfileTabData';

// ─── Lifecycle ────────────────────────────────────────────────────────────

const fetchMock = vi.fn();

beforeEach(() => {
  mockData = reply();
  mockRefetch.mockReset().mockResolvedValue({ data: reply() });
  mockUpdateProfile.mockReset().mockResolvedValue({ data: {} });
  mockUpsertLink.mockReset().mockResolvedValue({ data: {} });
  mockDeleteLink.mockReset().mockResolvedValue({ data: {} });
  mockSetLabels.mockReset().mockResolvedValue({ data: {} });
  mockRequestUpload.mockReset().mockResolvedValue({
    data: { requestUpload: { token: 'upload-token', url: 'https://files.test/upload' } },
  });
  mockHandleError.mockReset();
  mockNotify.mockReset();
  fetchMock.mockReset().mockResolvedValue({ ok: true, status: 201 });
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const saveAll = async (result: { current: ReturnType<typeof useUserProfileTabData> }) => {
  let ok = false;
  await act(async () => {
    ok = await result.current.unsaved.saveAll();
  });
  return ok;
};

// ─── Tests ────────────────────────────────────────────────────────────────

describe('useUserProfileTabData — initial state', () => {
  it('seeds the local buffer from the native face with nothing to save', () => {
    const { result } = renderHook(() => useUserProfileTabData('user-1'));
    expect(result.current.values?.displayName).toBe('Ada');
    expect(result.current.values?.email).toBe('ada@example.test');
    expect(result.current.values?.skills.tags).toEqual(['typescript', 'react']);
    expect(result.current.values?.avatar).toEqual({ id: 'file-avatar', uri: '/api/files/file-avatar', altText: null });
    expect(result.current.unsaved.count).toBe(0);
  });

  it("offers the platform's file limits for the reference files (Config.storage)", () => {
    const { result } = renderHook(() => useUserProfileTabData('user-1'));
    expect(result.current.uploadLimits).toEqual({
      maxFileSize: 15728640,
      allowedMimeTypes: ['application/pdf', 'image/png'],
      canUpload: true,
    });
  });

  it('makes an unset phone editable when email is visible at the same tier', () => {
    const { result } = renderHook(() => useUserProfileTabData('user-1'));
    expect(result.current.values?.phone).toBe('');
    expect(result.current.unsaved.canSave).toBe(true);
  });

  it('returns null values when userId is undefined', () => {
    mockData = undefined;
    const { result } = renderHook(() => useUserProfileTabData(undefined));
    expect(result.current.values).toBeNull();
  });
});

describe('useUserProfileTabData — unsaved changes', () => {
  it('counts one change per changed field, and none once a field is back to its saved value', () => {
    const { result } = renderHook(() => useUserProfileTabData('user-1'));

    act(() => result.current.onChange({ displayName: 'Ada L.', city: 'Paris', country: 'FR' }));
    expect(result.current.unsaved.count).toBe(3);

    act(() => result.current.onChange({ displayName: 'Ada' }));
    expect(result.current.unsaved.count).toBe(2);
  });

  it('counts each label set, social link and reference change once', () => {
    const { result } = renderHook(() => useUserProfileTabData('user-1'));

    act(() => {
      result.current.onChange({ skills: { tags: ['typescript'] } });
      result.current.onUpdateRecognizedReference('github', 'https://github.com/ada');
      result.current.onReferencesChange([{ name: 'Twitter', uri: 'https://x.com/ada', description: '' }]);
    });
    // Skills + new GitHub link + new Twitter row + removed "Personal" row.
    expect(result.current.unsaved.count).toBe(4);
  });

  it('cannot save while a required name is empty', () => {
    const { result } = renderHook(() => useUserProfileTabData('user-1'));
    expect(result.current.unsaved.saveBlockedReason).toBeUndefined();

    act(() => result.current.onChange({ lastName: ' ' }));
    expect(result.current.unsaved.canSave).toBe(false);
    expect(result.current.unsaved.saveBlockedReason).toBe('user.profile.identity.lastName.required');
  });

  it('reset puts every field back to its saved value', () => {
    const { result } = renderHook(() => useUserProfileTabData('user-1'));
    act(() => result.current.onChange({ tagline: 'Poet', bio: 'New bio' }));
    act(() => result.current.unsaved.reset());
    expect(result.current.values?.tagline).toBe('Mathematician');
    expect(result.current.unsaved.count).toBe(0);
  });

  it('reset increments resetGeneration', () => {
    const { result } = renderHook(() => useUserProfileTabData('user-1'));
    const before = result.current.resetGeneration;
    act(() => result.current.unsaved.reset());
    expect(result.current.resetGeneration).toBe(before + 1);
  });
});

describe('useUserProfileTabData — saveAll', () => {
  it('sends the names as identity fields and the rest as about in ONE updateActor, keeping the stored location', async () => {
    const { result } = renderHook(() => useUserProfileTabData('user-1'));
    act(() => result.current.onChange({ firstName: 'Augusta', tagline: 'Poet', city: 'Paris' }));

    expect(await saveAll(result)).toBe(true);
    expect(mockUpdateProfile).toHaveBeenCalledTimes(1);
    expect(mockUpdateProfile).toHaveBeenCalledWith({
      variables: {
        id: 'user-1',
        about: {
          tagline: 'Poet',
          location: { city: 'Paris', country: 'GB', addressLine1: '12 Square', postalCode: 'SW1' },
        },
        fields: { firstName: 'Augusta' },
      },
    });
    expect(result.current.unsaved.error).toBeNull();
  });

  it.each([
    ['', '+31201234567'],
    ['+31201234567', ''],
  ])('saves a changed phone (%s to %s)', async (before, after) => {
    mockData = reply({ ...baseUser(), phone: before || null });
    const { result } = renderHook(() => useUserProfileTabData('user-1'));
    act(() => result.current.onChange({ phone: after }));
    expect(await saveAll(result)).toBe(true);
    expect(mockUpdateProfile).toHaveBeenCalledTimes(1);
    expect(mockUpdateProfile).toHaveBeenCalledWith({ variables: { id: 'user-1', fields: { phone: after } } });
  });

  it('keeps the typed values and reports the error when the update fails', async () => {
    mockUpdateProfile.mockRejectedValueOnce(new Error('Server says no'));
    const { result } = renderHook(() => useUserProfileTabData('user-1'));
    act(() => result.current.onChange({ displayName: 'Ada L.' }));

    expect(await saveAll(result)).toBe(false);
    expect(result.current.unsaved.error).toBe('Server says no');
    expect(result.current.values?.displayName).toBe('Ada L.');
    expect(result.current.unsaved.count).toBe(1);
  });

  it("shows the server's reason, without ids, when the update is refused", async () => {
    mockUpdateProfile.mockRejectedValueOnce(
      new ApolloError({
        graphQLErrors: [
          {
            message: 'Display name (6df9be66-1c2d-4e5f-8a9b-0c1d2e3f4a5b) is already taken',
            extensions: { code: 'OPERATION_NOT_ALLOWED' },
          } as never,
        ],
      })
    );
    const { result } = renderHook(() => useUserProfileTabData('user-1'));
    act(() => result.current.onChange({ displayName: 'Ada L.' }));

    await saveAll(result);
    expect(result.current.unsaved.error).toContain('Display name is already taken');
    expect(result.current.unsaved.error).not.toContain('6df9be66');
  });

  it('reports the Save as failed when the refresh afterwards fails, so a retry cannot create the links twice', async () => {
    mockRefetch.mockRejectedValueOnce(new Error('Network down'));
    const { result } = renderHook(() => useUserProfileTabData('user-1'));
    act(() =>
      result.current.onReferencesChange([
        { id: 'link-2', name: 'Personal', uri: 'https://ada.example', description: 'Blog' },
        { name: 'Blog', uri: 'https://blog.test', description: '' },
      ])
    );

    expect(await saveAll(result)).toBe(false);
    expect(mockUpsertLink).toHaveBeenCalledTimes(1);
    expect(result.current.unsaved.error).toBe('Network down');
  });

  it('patches edited links with their stored role and title, and creates and deletes the others', async () => {
    const { result } = renderHook(() => useUserProfileTabData('user-1'));

    act(() => {
      result.current.onUpdateRecognizedReference('linkedin', 'https://linkedin.com/in/lovelace');
      result.current.onUpdateRecognizedReference('github', 'https://github.com/ada');
      // The shared editor emits the full arbitrary list: "Personal" removed, "Twitter" added.
      result.current.onReferencesChange([{ name: 'Twitter', uri: 'https://x.com/ada', description: '' }]);
    });

    await saveAll(result);

    expect(mockUpdateProfile).not.toHaveBeenCalled();
    expect(mockUpsertLink).toHaveBeenCalledTimes(3);
    expect(mockUpsertLink).toHaveBeenCalledWith({
      variables: {
        owner: 'user-1',
        id: 'link-1',
        role: 'linkedin',
        uri: 'https://linkedin.com/in/lovelace',
        title: 'LinkedIn',
        description: '',
      },
    });
    expect(mockUpsertLink).toHaveBeenCalledWith({
      variables: {
        owner: 'user-1',
        id: undefined,
        role: 'reference',
        uri: 'https://x.com/ada',
        title: 'Twitter',
        description: '',
      },
    });
    expect(mockUpsertLink).toHaveBeenCalledWith({
      variables: {
        owner: 'user-1',
        id: undefined,
        role: 'github',
        uri: 'https://github.com/ada',
        title: 'github',
        description: '',
      },
    });
    expect(mockDeleteLink).toHaveBeenCalledWith({ variables: { id: 'link-2' } });
  });

  it("links an uploaded reference file as the link's file", async () => {
    const { result } = renderHook(() => useUserProfileTabData('user-1'));
    const uri = '/api/files/0193b5d2-7c1e-7a00-8b1e-1a2b3c4d5e6f';
    act(() =>
      result.current.onReferencesChange([
        { id: 'link-2', name: 'Personal', uri: 'https://ada.example', description: 'Blog' },
        { name: 'CV', uri, description: '' },
      ])
    );

    await saveAll(result);

    expect(mockUpsertLink).toHaveBeenCalledWith({
      variables: {
        owner: 'user-1',
        id: undefined,
        role: 'reference',
        uri,
        title: 'CV',
        description: '',
        file: '0193b5d2-7c1e-7a00-8b1e-1a2b3c4d5e6f',
      },
    });
  });

  it('removes a social link whose URL is emptied: the server keeps no tile without a URL', async () => {
    const { result } = renderHook(() => useUserProfileTabData('user-1'));
    act(() => result.current.onUpdateRecognizedReference('linkedin', ''));

    await saveAll(result);

    expect(mockDeleteLink).toHaveBeenCalledWith({ variables: { id: 'link-1' } });
    expect(mockUpsertLink).not.toHaveBeenCalled();
  });

  it('replaces only the changed label set', async () => {
    mockRefetch.mockImplementationOnce(async () => {
      mockData = reply({ ...baseUser(), keywords: ['math'] });
      return { data: mockData };
    });
    const { result, rerender } = renderHook(() => useUserProfileTabData('user-1'));
    act(() => result.current.onChange({ keywords: { tags: ['math'] } }));

    await saveAll(result);
    rerender();

    expect(mockSetLabels).toHaveBeenCalledTimes(1);
    expect(mockSetLabels).toHaveBeenCalledWith({ variables: { entity: 'user-1', name: 'keywords', values: ['math'] } });
    expect(mockUpdateProfile).not.toHaveBeenCalled();
    expect(result.current.unsaved.count).toBe(0);
  });

  it('keeps a refused label set buffered and counted', async () => {
    mockSetLabels.mockRejectedValueOnce(new Error('refused'));
    const { result } = renderHook(() => useUserProfileTabData('user-1'));
    act(() => result.current.onChange({ skills: { tags: ['go'] } }));

    expect(await saveAll(result)).toBe(false);
    expect(result.current.values?.skills.tags).toEqual(['go']);
    expect(result.current.unsaved.count).toBe(1);
  });
});

describe('useUserProfileTabData — avatar (FR-024, crop-then-commit)', () => {
  it('opens the crop dialog with the avatar slot limits on file pick — no upload yet', () => {
    const { result } = renderHook(() => useUserProfileTabData('user-1'));

    const file = new File(['avatar-bytes'], 'avatar.png', { type: 'image/png' });
    act(() => result.current.onUploadAvatar(file));

    expect(result.current.pendingAvatarCrop?.file).toBe(file);
    expect(result.current.pendingAvatarCrop?.config).toEqual({
      aspectRatio: 1,
      minWidth: 190,
      maxWidth: 410,
      minHeight: 190,
      maxHeight: 410,
    });
    expect(mockRequestUpload).not.toHaveBeenCalled();
  });

  it('cancel clears pendingAvatarCrop and fires no upload', () => {
    const { result } = renderHook(() => useUserProfileTabData('user-1'));

    act(() => result.current.onUploadAvatar(new File(['avatar-bytes'], 'avatar.png', { type: 'image/png' })));
    act(() => result.current.onAvatarCropCancel());

    expect(result.current.pendingAvatarCrop).toBeNull();
    expect(mockRequestUpload).not.toHaveBeenCalled();
  });

  it('crop save requests the avatar slot on the user, PUTs the file and shows the stored image', async () => {
    const uploaded = baseUser();
    uploaded.about.avatar = [
      {
        __typename: 'AboutFacet',
        namespace: 'profile',
        name: 'avatar',
        value: { file_id: 'file-new', alt: 'Me' } as never,
      },
    ];
    mockRefetch.mockResolvedValueOnce({ data: reply(uploaded) });
    const { result } = renderHook(() => useUserProfileTabData('user-1'));

    const cropped = new File(['cropped-bytes'], 'avatar.png', { type: 'image/png' });
    act(() => result.current.onUploadAvatar(cropped));
    await act(async () => {
      result.current.onAvatarCropComplete(cropped, 'Me');
      await waitFor(() => expect(result.current.uploadingAvatar).toBe(false));
    });

    expect(mockRequestUpload).toHaveBeenCalledWith({
      variables: {
        owner: 'user-1',
        mime: 'image/png',
        size: cropped.size,
        destination: 'avatar',
        displayName: 'avatar.png',
        alt: 'Me',
      },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://files.test/upload',
      expect.objectContaining({ method: 'PUT', body: cropped })
    );
    expect(result.current.values?.avatar).toEqual({ id: 'file-new', uri: '/api/files/file-new', altText: 'Me' });
  });

  it('shows a refused upload instead of swallowing it', async () => {
    const refusal = new ApolloError({ graphQLErrors: [{ message: 'forbidden' } as never] });
    mockRequestUpload.mockRejectedValueOnce(refusal);
    const { result } = renderHook(() => useUserProfileTabData('user-1'));

    const cropped = new File(['cropped-bytes'], 'avatar.png', { type: 'image/png' });
    act(() => result.current.onUploadAvatar(cropped));
    await act(async () => {
      result.current.onAvatarCropComplete(cropped, '');
      await waitFor(() => expect(result.current.uploadingAvatar).toBe(false));
    });

    expect(mockHandleError).toHaveBeenCalledWith(refusal);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
