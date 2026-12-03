import { ApolloError } from '@apollo/client';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { NativeHubDetailsFragment } from '@/core/apollo/generated-v2/graphql-schema';

const updateCatalogueMock = vi.fn();
const requestUpload = vi.fn();
const setLabels = vi.fn();
const fetchUpload = vi.fn();
const refetch = vi.fn();
const mutationOptions: Record<string, unknown> = {};

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeUpdatePackMutation: (options: unknown) => {
    mutationOptions.updateCatalogue = options;
    return [updateCatalogueMock];
  },
  useV2UserProfileSetLabelsMutation: (options: unknown) => {
    mutationOptions.setLabels = options;
    return [setLabels];
  },
  useRequestVisualUploadMutation: (options: unknown) => {
    mutationOptions.requestUpload = options;
    return [requestUpload];
  },
}));

vi.mock('@/domain/common/visual/v2/useVisualConstraints', () => ({
  useVisualConstraints: () => ({ constraintsFor: () => ({ maxWidth: 1200, minWidth: 200 }) }),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { exists: () => false } }),
}));

const { useHubAboutTabData } = await import('../hooks/useHubAboutTabData');

const baseHub: NativeHubDetailsFragment = {
  __typename: 'InnovationHub',
  id: 'hub-1',
  url: '/hub/demo-name-id',
  subdomain: 'demo',
  can: { update: true },
  tags: ['alpha'],
  about: {
    displayName: 'Demo Innovation Hub',
    description: 'Existing description',
    tagline: 'tagline',
    banner: [{ namespace: 'profile', name: 'banner', value: { file_id: 'banner-1' } }],
  },
};

beforeEach(() => {
  updateCatalogueMock.mockReset();
  requestUpload.mockReset();
  setLabels.mockReset();
  refetch.mockReset().mockResolvedValue({ data: { node: baseHub } });
  fetchUpload.mockReset().mockResolvedValue({ ok: true });
  vi.stubGlobal('fetch', fetchUpload);
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useHubAboutTabData', () => {
  test('shows its own save and upload failures, so both mutations opt out of the global error handler', () => {
    renderHook(() => useHubAboutTabData(baseHub, refetch));
    const ownErrorHandling = { context: { skipGlobalErrorHandler: true } };
    expect(mutationOptions).toEqual({
      updateCatalogue: ownErrorHandling,
      requestUpload: ownErrorHandling,
      setLabels: ownErrorHandling,
    });
  });

  test('seeds local values from the hub on first render', () => {
    const { result } = renderHook(() => useHubAboutTabData(baseHub, refetch));
    // After the seeding effect runs, values match the mapper output.
    expect(result.current.values.subdomain).toBe('demo');
    expect(result.current.values.name).toBe('Demo Innovation Hub');
    expect(result.current.values.tags).toEqual(['alpha']);
  });

  test('onChange flips the dirty flag for the changed section only', () => {
    const { result } = renderHook(() => useHubAboutTabData(baseHub, refetch));
    act(() => result.current.onChange({ name: 'New Name' }));
    expect(result.current.dirty.name).toBe(true);
    // subdomain stays false because the field is read-only (immutable post-creation).
    expect(result.current.dirty.subdomain).toBe(false);
    expect(result.current.dirty.tagline).toBe(false);
  });

  test('onSaveSection blocks the mutation on invalid input and surfaces the error', () => {
    const { result } = renderHook(() => useHubAboutTabData(baseHub, refetch));
    act(() => result.current.onChange({ name: '' }));
    act(() => result.current.onSaveSection('name'));
    expect(updateCatalogueMock).not.toHaveBeenCalled();
    expect(result.current.errors.name).toBe('settings.about.name.errors.required');
    expect(result.current.saveStatus.name).toBeUndefined();
  });

  test('onSaveSection fires updateCatalogue with the matching partial profile input', async () => {
    updateCatalogueMock.mockResolvedValue({ data: { updateCatalogue: { id: 'hub-1' } } });
    const { result } = renderHook(() => useHubAboutTabData(baseHub, refetch));

    act(() => result.current.onChange({ name: 'New Display Name' }));
    await act(async () => {
      result.current.onSaveSection('name');
    });

    expect(updateCatalogueMock).toHaveBeenCalledWith({
      variables: { input: { id: 'hub-1', about: { displayName: 'New Display Name' } } },
    });
    await waitFor(() => expect(result.current.saveStatus.name).toBe('saved'));
  });

  test('saved status auto-clears to idle after the flash window', async () => {
    updateCatalogueMock.mockResolvedValue({ data: { updateCatalogue: { id: 'hub-1' } } });
    const { result } = renderHook(() => useHubAboutTabData(baseHub, refetch));

    act(() => result.current.onChange({ tagline: 'new tagline' }));
    await act(async () => {
      result.current.onSaveSection('tagline');
    });
    await waitFor(() => expect(result.current.saveStatus.tagline).toBe('saved'));

    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    await waitFor(() => expect(result.current.saveStatus.tagline).toBe('idle'));
  });

  test('a connection failure shows the generic save error inline and restores idle', async () => {
    updateCatalogueMock.mockRejectedValue(new ApolloError({ networkError: new Error('Failed to fetch') }));
    const { result } = renderHook(() => useHubAboutTabData(baseHub, refetch));

    act(() => result.current.onChange({ name: 'Different Name' }));
    await act(async () => {
      result.current.onSaveSection('name');
    });
    await waitFor(() => expect(result.current.errors.name).toBe('settings.about.save.errorPrefix'));
    expect(result.current.saveStatus.name).toBe('idle');
  });

  test("a refused save shows the server's reason inline", async () => {
    updateCatalogueMock.mockRejectedValue(
      new ApolloError({
        graphQLErrors: [{ message: 'Display name is taken', extensions: { code: 'BAD_USER_INPUT' } }],
      })
    );
    const { result } = renderHook(() => useHubAboutTabData(baseHub, refetch));

    act(() => result.current.onChange({ name: 'Different Name' }));
    await act(async () => {
      result.current.onSaveSection('name');
    });
    await waitFor(() => expect(result.current.errors.name).toContain('Display name is taken'));
  });

  test('onBannerFileSelected stages a pending crop and does NOT fire upload immediately', async () => {
    const { result } = renderHook(() => useHubAboutTabData(baseHub, refetch));

    const file = new File(['data'], 'banner.png', { type: 'image/png' });
    await act(async () => {
      result.current.onBannerFileSelected(file);
    });

    // Upload is deferred — cropper must confirm first.
    expect(requestUpload).not.toHaveBeenCalled();
    expect(result.current.pendingBannerCrop).not.toBeNull();
    expect(result.current.pendingBannerCrop?.file).toBe(file);
    // Crop config overrides `visual.aspectRatio` with HUB_BANNER_ASPECT_RATIO (=6)
    // so the cropper preview matches the displayed banner exactly (WYSIWYG).
    // The visual fixture's 1.5 aspectRatio is intentionally ignored.
    expect(result.current.pendingBannerCrop?.config.aspectRatio).toBe(6);
    // Width/height bounds from the visual ARE still respected.
    expect(result.current.pendingBannerCrop?.config.maxWidth).toBe(1200);
    expect(result.current.pendingBannerCrop?.config.minWidth).toBe(200);
  });

  test('onBannerCropComplete fires uploadVisual with the cropped file and alt text, clears pending crop', async () => {
    requestUpload.mockResolvedValue({
      data: { requestUpload: { url: '/upload/banner-2', token: 'upload-token' } },
    });
    refetch.mockResolvedValue({
      data: {
        node: {
          ...baseHub,
          about: {
            ...baseHub.about,
            banner: [{ namespace: 'profile', name: 'banner', value: { file_id: 'banner-2' } }],
          },
        },
      },
    });
    const { result } = renderHook(() => useHubAboutTabData(baseHub, refetch));

    const original = new File(['data'], 'banner.png', { type: 'image/png' });
    act(() => result.current.onBannerFileSelected(original));

    const cropped = new File(['cropped'], 'banner-cropped.png', { type: 'image/png' });
    await act(async () => {
      result.current.onBannerCropComplete({ file: cropped, altText: 'My banner' });
    });

    expect(requestUpload).toHaveBeenCalledWith({
      variables: {
        owner: 'hub-1',
        mime: 'image/png',
        size: cropped.size,
        destination: 'banner',
        displayName: cropped.name,
        alt: 'My banner',
      },
    });
    expect(fetchUpload).toHaveBeenCalledWith(
      '/upload/banner-2',
      expect.objectContaining({ method: 'PUT', body: cropped })
    );
    expect(result.current.pendingBannerCrop).toBeNull();
    await waitFor(() => expect(result.current.values.bannerImageUrl).toBe('/api/files/banner-2'));
  });

  test('onBannerCropCancel clears pending crop without uploading', () => {
    const { result } = renderHook(() => useHubAboutTabData(baseHub, refetch));

    const file = new File(['data'], 'banner.png', { type: 'image/png' });
    act(() => result.current.onBannerFileSelected(file));
    expect(result.current.pendingBannerCrop).not.toBeNull();

    act(() => result.current.onBannerCropCancel());
    expect(result.current.pendingBannerCrop).toBeNull();
    expect(requestUpload).not.toHaveBeenCalled();
  });
});
