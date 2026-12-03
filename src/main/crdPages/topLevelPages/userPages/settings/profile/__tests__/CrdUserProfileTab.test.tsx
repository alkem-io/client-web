import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TabUnsavedChanges } from '@/main/crdPages/utils/tabUnsavedChanges';

const published = vi.fn<(unsaved: TabUnsavedChanges) => void>();
const viewProps = vi.fn<(props: { referencesKey?: unknown }) => void>();
let uploading = false;
const unsaved: TabUnsavedChanges = {
  count: 1,
  canSave: true,
  saveBlockedReason: 'own reason',
  saving: false,
  error: null,
  saveAll: vi.fn(),
  reset: vi.fn(),
};

vi.mock('react-i18next', () => ({
  useTranslation: (ns?: string) => ({
    t: (key: string, options?: { ns?: string }) => `${options?.ns ?? ns ?? 'tab'}:${key}`,
  }),
}));
// The bio images and reference files go through the native file contract on the user.
const markdownOwner = vi.hoisted(() => vi.fn());
vi.mock('@/main/crdPages/markdown/useNativeMarkdownUpload', () => ({
  useNativeMarkdownUpload: (owner: string | undefined) => {
    markdownOwner(owner);
    return { onImageUpload: vi.fn(), iframeAllowedUrls: [], onError: vi.fn() };
  },
}));
vi.mock('../../../useUserPageRouteContext', () => ({ default: () => ({ userId: 'user-1' }) }));
vi.mock('@/main/crdPages/utils/useCityOptions', () => ({
  useCityOptions: () => ({ options: [], onRequest: vi.fn() }),
}));
const referenceUpload = vi.hoisted(() => vi.fn());
vi.mock('@/main/crdPages/utils/useNativeReferenceFileUpload', () => ({
  useNativeReferenceFileUpload: (owner: string | undefined, limits: unknown) => {
    referenceUpload(owner, limits);
    return { onFileUpload: vi.fn(), accept: '.pdf', canUpload: true, uploading };
  },
}));
// The legacy storage reads are never used by the tab.
vi.mock('@/domain/storage/StorageBucket/useStorageConfig', () => ({
  default: () => {
    throw new Error('Unserved query');
  },
}));
vi.mock('@/main/crdPages/topLevelPages/common/settingsUnsavedChanges', () => ({
  useSettingsTabUnsavedChanges: (next: TabUnsavedChanges) => published(next),
}));
vi.mock('../useUserProfileTabData', () => ({
  default: () => ({
    values: null,
    loading: false,
    pendingAvatarCrop: null,
    unsaved,
    resetGeneration: 7,
    uploadLimits: { maxFileSize: 1024, allowedMimeTypes: ['application/pdf'], canUpload: true },
  }),
}));
vi.mock('@/crd/components/user/settings/UserProfileTabView', () => ({
  UserProfileTabView: (props: { referencesKey?: unknown }) => {
    viewProps(props);
    return null;
  },
}));
vi.mock('@/crd/components/common/ImageCropDialog', () => ({ ImageCropDialog: () => null }));

import CrdUserProfileTab from '../CrdUserProfileTab';

beforeEach(() => {
  published.mockClear();
  viewProps.mockClear();
});

describe('CrdUserProfileTab — no Save while files upload', () => {
  it('withholds Save with the blocked reason while an upload runs', () => {
    uploading = true;
    render(<CrdUserProfileTab />);

    const last = published.mock.calls[published.mock.calls.length - 1][0];
    expect(last.canSave).toBe(false);
    expect(last.saveBlockedReason).toBe('crd-common:fileSelection.saveBlocked');
  });

  it("passes the data hook's own values when no upload runs", () => {
    uploading = false;
    render(<CrdUserProfileTab />);

    const last = published.mock.calls[published.mock.calls.length - 1][0];
    expect(last.canSave).toBe(true);
    expect(last.saveBlockedReason).toBe('own reason');
  });

  it("keys the references editor on the data hook's resetGeneration", () => {
    render(<CrdUserProfileTab />);
    expect(viewProps.mock.calls[viewProps.mock.calls.length - 1][0].referencesKey).toBe(7);
  });

  it("uploads the bio's images and the reference files on the user, under the platform's limits", () => {
    render(<CrdUserProfileTab />);
    expect(markdownOwner).toHaveBeenCalledWith('user-1');
    expect(referenceUpload).toHaveBeenCalledWith('user-1', {
      maxFileSize: 1024,
      allowedMimeTypes: ['application/pdf'],
      canUpload: true,
    });
  });
});
