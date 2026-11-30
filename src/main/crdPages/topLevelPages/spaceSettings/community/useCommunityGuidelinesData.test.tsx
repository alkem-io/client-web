import { ApolloProvider } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCapturingClient } from '@/main/crdPages/dashboard/nativeTestClient';

// Upstream useCommunityGuidelinesData.test.ts, ported to the native data hook (native reference upload mocked).

vi.mock('@/domain/space/hooks/useSpacePage', async importOriginal => ({
  ...(await importOriginal<typeof import('@/domain/space/hooks/useSpacePage')>()),
  useSpacePageData: () => ({ node: { id: 'space-1' } }),
}));
vi.mock('@/domain/space/context/spacePageShellMapper', () => ({
  pageSpace: () => ({ id: 'space-1', can: { update: true }, about: { facets: [] } }),
}));
vi.mock('@/main/crdPages/space/dataMappers/spacePageDataMapper', () => ({
  nativeGuidelines: () => ({ displayName: 'Guidelines', description: 'Be kind' }),
}));
vi.mock('@/main/crdPages/templates/settingsTemplates/useReportTemplateFailure', () => ({
  useReportTemplateFailure: () => vi.fn(),
}));
const referenceUpload = vi.hoisted(() => ({ uploading: false }));
vi.mock('@/domain/storage/StorageBucket/StorageConfigContext', () => ({
  useStorageConfigContext: () => undefined,
}));
vi.mock('@/main/crdPages/utils/useReferenceFileUpload', () => ({
  useReferenceFileUpload: () => ({
    onFileUpload: undefined,
    accept: undefined,
    canUpload: false,
    uploading: referenceUpload.uploading,
  }),
}));

import { useCommunityGuidelinesData } from './useCommunityGuidelinesData';

const render = () => {
  const { client } = createCapturingClient({});
  const wrapper = ({ children }: PropsWithChildren) => <ApolloProvider client={client}>{children}</ApolloProvider>;
  return renderHook(() => useCommunityGuidelinesData('space-1'), { wrapper });
};

describe('useCommunityGuidelinesData — Save', () => {
  afterEach(() => {
    referenceUpload.uploading = false;
  });

  it('withholds Save and reports referenceUploading while an upload runs', () => {
    referenceUpload.uploading = true;
    const { result } = render();

    act(() => result.current.onChange({ title: 'Renamed' }));
    expect(result.current.isDirty).toBe(true);
    expect(result.current.canSave).toBe(false);
    expect(result.current.referenceUploading).toBe(true);
  });

  it('allows Save of a dirty value when no upload runs', () => {
    const { result } = render();

    act(() => result.current.onChange({ title: 'Renamed' }));
    expect(result.current.isDirty).toBe(true);
    expect(result.current.canSave).toBe(true);
    expect(result.current.referenceUploading).toBe(false);
  });
});

describe('useCommunityGuidelinesData — Discard', () => {
  it('each reset drops the local edits and increments resetGeneration', () => {
    const { result } = render();
    const before = result.current.resetGeneration;

    act(() => result.current.onChange({ title: 'Renamed' }));
    act(() => result.current.onReset());
    expect(result.current.isDirty).toBe(false);
    expect(result.current.value.title).toBe('Guidelines');
    expect(result.current.resetGeneration).toBe(before + 1);
    act(() => result.current.onReset());
    expect(result.current.resetGeneration).toBe(before + 2);
  });
});
