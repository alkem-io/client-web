/** @vitest-environment jsdom */
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NativeDeleteManagedTemplateDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { useTemplatesManager } from '../useTemplatesManager';
import { nativeTemplate, nativeTemplateWrapper, templateLibraryMock, templatesMock } from './nativeTemplateMocks';

const harness = vi.hoisted(() => ({ report: vi.fn(), notify: vi.fn() }));
vi.mock('../settingsTemplates/useReportTemplateFailure', () => ({ useReportTemplateFailure: () => harness.report }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => harness.notify }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('../useTemplateForms', () => ({ useTemplateForms: () => ({ openCreate: vi.fn() }) }));
vi.mock('../settingsTemplates/useSettingsSaveSpaceAsTemplate', () => ({
  dropCachedTemplateLists: (cache: { evict: (args: unknown) => void; gc: () => void }) => {
    cache.evict({ id: 'ROOT_QUERY', fieldName: 'templates' });
    cache.gc();
  },
}));

const seed = [nativeTemplate('template', 'SPACE', 'Seed')];
const options = { holderKind: 'space' as const, templatesSetId: undefined, scopeId: 'space', accountId: 'account' };

beforeEach(() => vi.clearAllMocks());

describe('native templates manager', () => {
  it('groups the native scope results and keeps the existing import sources', async () => {
    const { result } = renderHook(() => useTemplatesManager(options), {
      wrapper: nativeTemplateWrapper([
        templatesMock('space', seed),
        templateLibraryMock(['SPACE'], [nativeTemplate('pack-template', 'SPACE', 'Pack template')], 'account'),
        templateLibraryMock(['SPACE'], []),
      ]),
    });
    await waitFor(() => expect(result.current.categories[0].templates[0].name).toBe('Seed'));
    expect(result.current.categories.map(c => c.type)).toEqual([
      'space',
      'callout',
      'whiteboard',
      'post',
      'classification',
      'communityGuidelines',
    ]);
    act(() => result.current.onImport('space'));
    await waitFor(() => expect(result.current.importPicker.sources[0].templates[0].id).toBe('pack-template'));
  });

  it('confirms native deletion by template id and leaves cancellation local', async () => {
    const deletion = vi.fn(() => ({ data: { deleteTemplate: { deletedId: 'template' } } }));
    const { result } = renderHook(() => useTemplatesManager(options), {
      wrapper: nativeTemplateWrapper([
        templatesMock('space', seed),
        templatesMock('space', []),
        { request: { query: NativeDeleteManagedTemplateDocument, variables: { id: 'template' } }, result: deletion },
      ]),
    });
    await waitFor(() => expect(result.current.categories[0].templates).toHaveLength(1));
    act(() => result.current.onTemplateAction('unknown', 'delete'));
    expect(result.current.pendingDelete).toBeNull();
    act(() => result.current.onTemplateAction('template', 'delete'));
    expect(result.current.pendingDelete).toEqual({ id: 'template', name: 'Seed' });
    act(() => result.current.cancelDelete());
    await act(async () => result.current.confirmDelete());
    expect(deletion).not.toHaveBeenCalled();

    act(() => result.current.onTemplateAction('template', 'delete'));
    await act(async () => result.current.confirmDelete());
    expect(deletion).toHaveBeenCalledTimes(1);
    expect(result.current.pendingDelete).toBeNull();
    expect(result.current.deletingId).toBeNull();
  });

  it('keeps the duplicate action visible and reports an unsupported structural copy', async () => {
    const { result } = renderHook(() => useTemplatesManager(options), {
      wrapper: nativeTemplateWrapper([templatesMock('space', seed)]),
    });
    await waitFor(() => expect(result.current.categories[0].templates).toHaveLength(1));
    act(() => result.current.onTemplateAction('template', 'duplicate'));
    expect(harness.notify).toHaveBeenCalledWith(NOT_AVAILABLE_YET_KEY, 'error');
  });
});
