import { ApolloProvider } from '@apollo/client';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import type { LibraryFilter, TemplateKind } from '@/core/apollo/generated-v2/graphql-schema';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { NativeFoundationContext } from '@/core/foundation/NativeFoundationProvider';
import { createCapturingClient, type NativeReplies } from '@/main/crdPages/dashboard/nativeTestClient';
import { UrlResolverProvider } from '@/main/routing/urlResolver/UrlResolverProvider';
import { BreadcrumbsProvider } from '@/main/ui/breadcrumbs/BreadcrumbsContext';
import { hasSentinel, revealSentinels } from '@/test/sentinels';
import CrdInnovationLibraryPage from '../CrdInnovationLibraryPage';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const uuid = (number: number) => `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
const about = (displayName: string) => ({ __typename: 'About', displayName, description: '' });
const pack = (number: number, name: string) => ({
  __typename: 'InnovationPack',
  id: uuid(number),
  url: `/innovation-packs/pack-${number}`,
  about: about(name),
  tags: ['Workshops'],
  templateCount: 2,
  host: null,
});
const template = (number: number, name: string, kind: TemplateKind) => ({
  __typename: 'Template',
  id: uuid(number),
  kind,
  url: `/innovation-packs/workshop/template-${number}`,
  tags: ['Workshop'],
  about: { ...about(name), card: [], classification: [] },
  scope: pack(10, 'Workshop pack'),
  body: null,
  provider: null,
});

const page = (nodes: Array<{ id: string }>, endCursor: string | null = null) => ({
  library: {
    __typename: 'NodeConnection',
    totalCount: nodes.length + Number(endCursor !== null),
    edges: nodes.map(node => ({ __typename: 'NodeEdge', cursor: endCursor ?? `opaque:${node.id}`, node })),
    pageInfo: {
      __typename: 'PageInfo',
      hasNextPage: endCursor !== null,
      hasPreviousPage: false,
      startCursor: nodes.length > 0 ? (endCursor ?? `opaque:${nodes[0].id}`) : null,
      endCursor: endCursor ?? (nodes.length ? `opaque:${nodes[nodes.length - 1].id}` : null),
    },
  },
});

function renderLibrary(replies: NativeReplies) {
  const fixture = createCapturingClient(replies);
  render(
    <ApolloProvider client={fixture.client}>
      <NativeFoundationContext value={{ data: undefined, loading: false, error: undefined, refetch: vi.fn() }}>
        <MemoryRouter initialEntries={['/innovation-library']}>
          <UrlResolverProvider>
            <BreadcrumbsProvider>
              <CrdInnovationLibraryPage />
            </BreadcrumbsProvider>
          </UrlResolverProvider>
        </MemoryRouter>
      </NativeFoundationContext>
    </ApolloProvider>
  );
  return fixture.requests;
}

const templatesRegion = () => screen.getByRole('region', { name: 'library.templates.heading' });
const packsRegion = () => screen.getByRole('region', { name: 'library.packs.heading' });
const inTemplates = () => within(templatesRegion());
const inPacks = () => within(packsRegion());

test('loads the native template library, appends the opaque page and previews an appended template', async () => {
  const requests = renderLibrary({
    InnovationLibraryPage: ({ filter, after }) =>
      (filter as LibraryFilter).itemType === 'INNOVATION_PACK'
        ? page([])
        : after
          ? page([template(2, 'Response introduction', 'RESPONSE_DEFAULT')])
          : page([template(1, 'Space starter', 'SPACE')], 'templates-next'),
    ResponseDefaultTemplateBody: () => ({
      node: {
        __typename: 'Template',
        id: uuid(2),
        about: {
          __typename: 'About',
          response: [{ __typename: 'AboutFacet', name: 'response_default', value: 'Plan the workshop' }],
        },
      },
    }),
  });
  await inTemplates().findByText('Space starter');
  await revealSentinels(templatesRegion());
  await userEvent.click(await inTemplates().findByRole('button', { name: 'card.preview: Response introduction' }));
  expect(await within(screen.getByRole('dialog')).findByText('Plan the workshop')).toBeInTheDocument();
  expect(inTemplates().getByText('Space starter')).toBeInTheDocument();
  expect(hasSentinel(templatesRegion())).toBe(false);
  expect(requests.map(request => request.variables)).toEqual([
    { first: 10, filter: { itemType: 'TEMPLATE' } },
    { first: 10, filter: { itemType: 'INNOVATION_PACK' } },
    { first: 10, filter: { itemType: 'TEMPLATE' }, after: 'templates-next' },
    { id: uuid(2) },
  ]);
});

test('sends the selected native kind with the debounced template search', async () => {
  const requests = renderLibrary({
    InnovationLibraryPage: ({ filter }) => {
      const { itemType, kinds, terms } = filter as LibraryFilter;
      return itemType === 'TEMPLATE' && kinds?.includes('POST') && terms?.includes('first session')
        ? page([template(3, 'First session guide', 'POST')])
        : page([]);
    },
  });
  await userEvent.click(inTemplates().getByRole('button', { name: 'library.filter.all' }));
  await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'library.filter.types.callout' }));
  await userEvent.keyboard('{Escape}');
  await userEvent.type(inTemplates().getByRole('searchbox'), '  first session  ');
  expect(await inTemplates().findByText('First session guide')).toBeInTheDocument();
  expect(requests.at(-1)?.variables).toEqual({
    first: 10,
    filter: { itemType: 'TEMPLATE', kinds: ['POST'], terms: ['first session'] },
  });
});

test('searches and pages the native packs without changing the template query', async () => {
  const requests = renderLibrary({
    InnovationLibraryPage: ({ filter, after }) => {
      const { itemType, terms } = filter as LibraryFilter;
      if (itemType !== 'INNOVATION_PACK') return page([]);
      if (!terms) return page([pack(10, 'Promoted pack')]);
      return after ? page([pack(12, 'Workshop planning')]) : page([pack(11, 'Workshop facilitation')], 'packs-next');
    },
  });
  await inPacks().findByText('Promoted pack');
  await userEvent.type(inPacks().getByRole('searchbox'), '  Workshop  ');
  await inPacks().findByText('Workshop facilitation');
  await revealSentinels(packsRegion());
  expect(await inPacks().findByText('Workshop planning')).toBeInTheDocument();
  expect(inPacks().getByRole('link', { name: /Workshop facilitation/ })).toHaveAttribute(
    'href',
    '/innovation-packs/pack-11'
  );
  expect(inPacks().getAllByText('packCard.templateCount')).toHaveLength(2);
  expect(inPacks().queryByText('Promoted pack')).toBeNull();
  expect(requests.at(-1)?.variables).toEqual({
    first: 10,
    filter: { itemType: 'INNOVATION_PACK', terms: ['Workshop'] },
    after: 'packs-next',
  });
  expect(requests.filter(request => (request.variables.filter as LibraryFilter).itemType === 'TEMPLATE')).toHaveLength(
    1
  );
});

test('keeps the templates visible and the pack search usable when the server refuses the pack query', async () => {
  renderLibrary({
    InnovationLibraryPage: ({ filter }) => {
      if ((filter as LibraryFilter).itemType === 'INNOVATION_PACK') {
        throw new GraphQLError('Unavailable', { extensions: { code: 'UNAVAILABLE' } });
      }
      return page([template(1, 'Space starter', 'SPACE')]);
    },
  });
  expect(await inPacks().findByRole('alert')).toHaveTextContent(NOT_AVAILABLE_YET_KEY);
  expect(inPacks().getByRole('searchbox')).toBeEnabled();
  expect(await inTemplates().findByText('Space starter')).toBeInTheDocument();
});

test('refreshes only the refused continuation when the server rejects an invalid cursor', async () => {
  let firstPageReads = 0;
  const requests = renderLibrary({
    InnovationLibraryPage: ({ filter, after }) => {
      if ((filter as LibraryFilter).itemType !== 'TEMPLATE') return page([]);
      if (after) throw new GraphQLError('invalid', { extensions: { code: 'VALIDATION' }, path: ['library'] });
      firstPageReads += 1;
      return firstPageReads === 1
        ? page([template(1, 'Space starter', 'SPACE')], 'expired')
        : page([template(2, 'New first template', 'SPACE')]);
    },
  });
  await waitFor(() => expect(hasSentinel(templatesRegion())).toBe(true));
  await revealSentinels(templatesRegion());
  expect(await inTemplates().findByText('New first template')).toBeInTheDocument();
  await waitFor(() => expect(inTemplates().queryByText('Space starter')).toBeNull());
  expect(
    requests.filter(request => (request.variables.filter as LibraryFilter).itemType === 'INNOVATION_PACK')
  ).toHaveLength(1);
});
