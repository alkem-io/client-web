import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LicenseEntitlementType } from '@/core/apollo/generated/graphql-schema';
import { updateMemoPreviewOnClose } from '@/main/crdPages/memo/CrdMemoDialog';
import { useMemoPreviewMarkdown } from '@/main/crdPages/memo/memoPreview';
import { canStartMemoSigning } from '@/main/crdPages/memo/useDocumentSigning';

describe('updateMemoPreviewOnClose', () => {
  it('leaves the preview alone when the editor never mounted or made no local edit, and shows the edit otherwise', async () => {
    const preview = renderHook(() => useMemoPreviewMarkdown('memo-close', undefined, 'Before editing'));
    const getHTML = vi.fn(() => '<p>After editing</p>');

    await act(() => updateMemoPreviewOnClose(null, 'memo-close', true));
    await act(() => updateMemoPreviewOnClose({ getHTML }, 'memo-close', false));
    expect(getHTML).not.toHaveBeenCalled();
    expect(preview.result.current).toBe('Before editing');

    await act(() => updateMemoPreviewOnClose({ getHTML }, 'memo-close', true));
    expect(preview.result.current).toBe('After editing\n');
  });
});

describe('canStartMemoSigning', () => {
  it.each([
    {
      canSign: true,
      entitlements: [LicenseEntitlementType.SpaceFlagMemoSigning],
      oidcProviders: ['cleverbase'],
      authenticationMethodsReady: true,
      expected: true,
    },
    {
      canSign: false,
      entitlements: [LicenseEntitlementType.SpaceFlagMemoSigning],
      oidcProviders: ['cleverbase'],
      authenticationMethodsReady: true,
      expected: false,
    },
    {
      canSign: true,
      entitlements: [],
      oidcProviders: ['cleverbase'],
      authenticationMethodsReady: true,
      expected: false,
    },
    {
      canSign: true,
      entitlements: [LicenseEntitlementType.SpaceFlagMemoSigning],
      oidcProviders: [],
      authenticationMethodsReady: true,
      expected: false,
    },
    {
      canSign: true,
      entitlements: [LicenseEntitlementType.SpaceFlagMemoSigning],
      oidcProviders: ['cleverbase'],
      authenticationMethodsReady: false,
      expected: false,
    },
  ])('returns $expected for the complete signing gate', gate => {
    expect(
      canStartMemoSigning(gate.canSign, gate.entitlements, gate.oidcProviders, gate.authenticationMethodsReady)
    ).toBe(gate.expected);
  });
});
