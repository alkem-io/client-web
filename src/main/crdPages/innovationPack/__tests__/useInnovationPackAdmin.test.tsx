/** @vitest-environment jsdom */
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { useInnovationPackAdmin } from '../useInnovationPackAdmin';

const h = vi.hoisted(() => ({
  updatePack: vi.fn(),
  setLabels: vi.fn(),
  upsert: vi.fn(),
  deleteLink: vi.fn(),
  report: vi.fn(),
  refetch: vi.fn(),
  pack: {
    __typename: 'InnovationPack',
    id: 'pack-1',
    url: '/innovation-packs/pack',
    about: { displayName: 'Existing name', description: 'Existing body', avatar: [] },
    host: { about: { displayName: 'Provider' } },
    tags: [],
    links: [],
    can: { update: true },
    listed: false,
    searchVisibility: 'ACCOUNT',
  },
}));

vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({
  default: () => ({ innovationPackId: h.pack.id, loading: false }),
}));
vi.mock('@/main/crdPages/templates/useTemplatesManager', () => ({
  useTemplatesManager: () => ({ loading: false, categories: [] }),
}));
vi.mock('@/main/crdPages/templates/settingsTemplates/useReportTemplateFailure', () => ({
  useReportTemplateFailure: () => h.report,
}));
vi.mock('@/main/crdPages/utils/useNativeReferenceFileUpload', () => ({
  useNativeReferenceFileUpload: () => ({ uploading: false }),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativePackAdminQuery: () => ({ data: { node: h.pack, config: {} }, refetch: h.refetch }),
  useNativeUpdatePackMutation: () => [h.updatePack],
  useNativePackUpsertReferenceMutation: () => [h.upsert],
  useNativePackDeleteReferenceMutation: () => [h.deleteLink],
  useV2UserProfileSetLabelsMutation: () => [h.setLabels],
  useRequestVisualUploadMutation: () => [vi.fn()],
}));

const savedLink = {
  id: 'saved-link',
  role: 'reference',
  uri: 'https://example.test/guide',
  title: 'Guide',
  description: '',
};
const refValue = { name: savedLink.title, uri: savedLink.uri, description: '' };

beforeEach(() => {
  vi.resetAllMocks();
  h.upsert.mockResolvedValue({ data: { upsertLink: { ...h.pack, links: [savedLink] } } });
  h.refetch.mockResolvedValue({ data: { node: { ...h.pack, links: [savedLink] } } });
});

it('updates the native catalogue and does not recreate a confirmed link after a later save fails', async () => {
  const { result } = renderHook(() => useInnovationPackAdmin());
  await waitFor(() => expect(result.current.form.value.name).toBe('Existing name'));
  act(() =>
    result.current.form.onChange({
      ...result.current.form.value,
      name: 'Updated pack',
      tags: ['template'],
      references: [refValue, { name: 'Next', uri: 'https://example.test/next' }],
    })
  );
  h.upsert
    .mockResolvedValueOnce({ data: { upsertLink: { ...h.pack, links: [savedLink] } } })
    .mockRejectedValueOnce(new Error('second link refused'))
    .mockResolvedValueOnce({ data: { upsertLink: { ...h.pack, links: [savedLink] } } })
    .mockResolvedValueOnce({
      data: {
        upsertLink: {
          ...h.pack,
          links: [savedLink, { ...savedLink, id: 'next', title: 'Next', uri: 'https://example.test/next' }],
        },
      },
    });

  act(() => result.current.form.onSubmit());
  await waitFor(() => expect(h.report).toHaveBeenCalledOnce());
  expect(result.current.form.value.references[0].id).toBe('saved-link');
  expect(h.updatePack).toHaveBeenCalledWith({
    variables: {
      input: {
        id: 'pack-1',
        about: { displayName: 'Updated pack', description: 'Existing body' },
        listed: false,
        searchVisibility: 'ACCOUNT',
      },
    },
  });
  expect(h.setLabels).toHaveBeenCalledWith({ variables: { entity: 'pack-1', name: 'tags', values: ['template'] } });

  act(() => result.current.form.onSubmit());
  await waitFor(() => expect(h.refetch).toHaveBeenCalledOnce());
  const guideWrites = h.upsert.mock.calls.filter(([arg]) => arg.variables.title === 'Guide');
  expect(guideWrites.map(([arg]) => arg.variables.id)).toEqual([undefined, 'saved-link']);
});
