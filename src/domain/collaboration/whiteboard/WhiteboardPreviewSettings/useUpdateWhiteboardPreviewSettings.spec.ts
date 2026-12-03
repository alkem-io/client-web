import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WhiteboardPreviewMode } from '@/core/apollo/generated/graphql-schema';

const notify = vi.fn();
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));

import useUpdateWhiteboardPreviewSettings from './useUpdateWhiteboardPreviewSettings';

describe('useUpdateWhiteboardPreviewSettings', () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    { mode: WhiteboardPreviewMode.Auto },
    { mode: WhiteboardPreviewMode.Custom, coordinates: { x: 1, y: 2, width: 30, height: 40 } },
    { mode: WhiteboardPreviewMode.Fixed, coordinates: { x: 5, y: 6, width: 70, height: 80 } },
  ])('says a $mode preview viewport is not available yet, without a request', async previewSettings => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const { result } = renderHook(() => useUpdateWhiteboardPreviewSettings());

    await act(async () => {
      await result.current.updateWhiteboardPreviewSettings(previewSettings);
    });

    expect(notify).toHaveBeenCalledWith('apollo.errors.userMessages.operations.notAvailableYet', 'error');
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
