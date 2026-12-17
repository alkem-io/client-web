/** @vitest-environment jsdom */
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  NativeDeleteManagedTemplateDocument,
  NativeUpdateManagedTemplateDocument,
  SettingsCaptureTemplateDocument,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { DocType, type PostCardFragment, TemplateKind } from '@/core/apollo/generated-v2/graphql-schema';
import { nativePost } from '@/main/crdPages/space/dataMappers/nativePostFixtures.test-utils';
import { calloutTemplateContentToFormValues } from '../calloutTemplateMapper';
import { useTemplatesManager } from '../useTemplatesManager';
import { nativeTemplate, nativeTemplateWrapper, templateLibraryMock, templatesMock } from './nativeTemplateMocks';

const harness = vi.hoisted(() => ({
  report: vi.fn(),
  notify: vi.fn(),
  openEditCallout: vi.fn(),
  bodyPost: undefined as unknown,
}));
vi.mock('../settingsTemplates/useReportTemplateFailure', () => ({ useReportTemplateFailure: () => harness.report }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => harness.notify }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('../useTemplateForms', () => ({
  useTemplateForms: () => ({ openCreate: vi.fn(), openEditCallout: harness.openEditCallout }),
}));
vi.mock('@/main/crdPages/innovationLibrary/innovationLibraryPreview', async importOriginal => ({
  ...(await importOriginal<typeof import('@/main/crdPages/innovationLibrary/innovationLibraryPreview')>()),
  // The lossy preview of a callout template: no response type, no framing document id.
  readLibraryTemplatePreview: async () => ({
    type: 'callout',
    framingKind: 'none',
    framingTitle: 'Preview title',
    allowedContributionTypes: [],
    commentsEnabled: true,
  }),
}));
// The loader's reads are covered by its own test: here it answers the mapped body post the test sets.
vi.mock('../loadCalloutTemplateFormValues', () => ({
  loadCalloutTemplateFormValues: async () =>
    harness.bodyPost
      ? calloutTemplateContentToFormValues(harness.bodyPost as PostCardFragment, { documents: [] })
      : null,
}));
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

  it.each([TemplateKind.Space, TemplateKind.Post, TemplateKind.Document])(
    'duplicates a %s catalogue template',
    async kind => {
      const original = nativeTemplate('template', kind, 'Seed');
      const copy = nativeTemplate('copy', kind, 'Seed');
      const duplicate = vi.fn(() => ({
        data: { createTemplate: { node: copy, omissions: [] } },
      }));
      const { result } = renderHook(() => useTemplatesManager(options), {
        wrapper: nativeTemplateWrapper([
          templatesMock('space', [original]),
          {
            request: {
              query: SettingsCaptureTemplateDocument,
              variables: {
                scope: 'space',
                kind,
                source: 'template',
                recursive: true,
                about: { displayName: 'Seed', description: 'Seed description' },
              },
            },
            result: duplicate,
          },
          templatesMock('space', [copy, original]),
        ]),
      });
      await waitFor(() => expect(result.current.categories.flatMap(category => category.templates)).toHaveLength(1));
      act(() => result.current.onTemplateAction('template', 'duplicate'));
      await waitFor(() => expect(duplicate).toHaveBeenCalledOnce());
      expect(harness.report).not.toHaveBeenCalled();
    }
  );

  it.each(['duplicate', 'import'])('guards rapid %s clicks and retries tags on the same copy', async action => {
    const original = { ...seed[0], tags: ['planning'] };
    const copied = nativeTemplate('copy', TemplateKind.Space, 'Seed');
    const create = vi.fn(() => ({ data: { createTemplate: { node: copied, omissions: [] } } }));
    const tag = vi.fn(() => ({ data: { updateTemplate: { node: copied, omissions: [] } } }));
    const update = {
      query: NativeUpdateManagedTemplateDocument,
      variables: { id: 'copy', tags: ['planning'] },
    };
    const { result } = renderHook(() => useTemplatesManager(options), {
      wrapper: nativeTemplateWrapper([
        { ...templatesMock('space', [original]), maxUsageCount: Number.POSITIVE_INFINITY },
        templateLibraryMock(['SPACE'], [original], 'account'),
        templateLibraryMock(['SPACE'], []),
        {
          request: {
            query: SettingsCaptureTemplateDocument,
            variables: {
              scope: 'space',
              kind: TemplateKind.Space,
              source: 'template',
              recursive: true,
              about: { displayName: 'Seed', description: 'Seed description' },
            },
          },
          result: create,
          maxUsageCount: 2,
        },
        { request: update, error: new Error('Tag write refused') },
        { request: update, result: tag },
      ]),
    });
    await waitFor(() => expect(result.current.categories[0].templates).toHaveLength(1));
    if (action === 'import') {
      act(() => result.current.onImport('space'));
      await waitFor(() => expect(result.current.importPicker.sources[0].templates).toHaveLength(1));
    }
    const copy = () =>
      action === 'import'
        ? result.current.importPicker.onImport('template')
        : result.current.onTemplateAction('template', 'duplicate');
    act(() => {
      copy();
      copy();
    });
    await waitFor(() =>
      expect(harness.report).toHaveBeenCalledWith(expect.objectContaining({ message: 'Tag write refused' }))
    );
    act(copy);
    await waitFor(() => expect(tag).toHaveBeenCalledOnce());
    expect(create).toHaveBeenCalledOnce();
    expect(harness.report).toHaveBeenCalledOnce();
  });

  describe('editing a collaboration-tool template', () => {
    const template = {
      ...nativeTemplate('template', TemplateKind.Post, 'Seed'),
      body: { __typename: 'Post', id: 'body-1', tags: [] },
    };
    const openEdit = async (bodyPost: PostCardFragment | undefined) => {
      harness.bodyPost = bodyPost;
      const { result } = renderHook(() => useTemplatesManager(options), {
        wrapper: nativeTemplateWrapper([templatesMock('space', [template as never])]),
      });
      await waitFor(() => expect(result.current.categories[1].templates).toHaveLength(1));
      act(() => result.current.onTemplateAction('template', 'edit'));
    };
    const common = { name: 'Seed', description: 'Seed description', tags: [] };

    it('opens the form with the response type of a Documents template', async () => {
      await openEdit(
        nativePost('body-1', { responseKind: 'document', responsePolicy: { allowed_document_types: ['office_text'] } })
      );
      await waitFor(() => expect(harness.openEditCallout).toHaveBeenCalledOnce());
      expect(harness.openEditCallout).toHaveBeenCalledWith(
        'template',
        'body-1',
        common,
        expect.objectContaining({ title: 'Post body-1', framingChip: 'none', responseTypes: ['document'] })
      );
    });

    it('opens the form with the memo of a Memo template', async () => {
      const memo = {
        __typename: 'DocumentContent',
        document: {
          __typename: 'Document',
          id: 'memo-1',
          docType: DocType.Richtext,
          url: null,
          preview: null,
          about: { __typename: 'About', displayName: 'Memo' },
          can: { __typename: 'DocumentCan', read: true, edit: true, share: false },
          attestations: [],
        },
      } as unknown as NonNullable<PostCardFragment['content']>;
      await openEdit(nativePost('body-1', { contentKind: 'document', content: memo }));
      await waitFor(() => expect(harness.openEditCallout).toHaveBeenCalledOnce());
      expect(harness.openEditCallout).toHaveBeenCalledWith(
        'template',
        'body-1',
        common,
        expect.objectContaining({ framingChip: 'memo', editMeta: expect.objectContaining({ memoId: 'memo-1' }) })
      );
    });

    it('opens nothing when the body post cannot be read', async () => {
      await openEdit(undefined);
      await waitFor(() => expect(harness.notify).toHaveBeenCalledWith(expect.any(String), 'error'));
      expect(harness.openEditCallout).not.toHaveBeenCalled();
    });
  });
});
