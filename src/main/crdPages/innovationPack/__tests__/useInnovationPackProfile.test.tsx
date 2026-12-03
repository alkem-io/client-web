import { ApolloProvider } from '@apollo/client';
import { render, screen, within } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { expect, test, vi } from 'vitest';
import { createCapturingClient } from '@/main/crdPages/dashboard/nativeTestClient';
import { BreadcrumbsProvider } from '@/main/ui/breadcrumbs/BreadcrumbsContext';
import CrdInnovationPackProfilePage from '../CrdInnovationPackProfilePage';

const packId = '00000000-0000-4000-8000-000000000001';
const templateId = '00000000-0000-4000-8000-000000000002';
const packUrl = '/innovation-packs/workshop';
const route = vi.hoisted(() => ({ innovationPackId: '', templateId: undefined as string | undefined, loading: false }));
vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({ default: () => route }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const about = (displayName: string) => ({ __typename: 'About', displayName, description: '' });

function renderProfile({ update = false, refuseTemplates = false, refuseManage = false, deepLink = false } = {}) {
  route.innovationPackId = packId;
  route.templateId = deepLink ? templateId : undefined;
  const fixture = createCapturingClient({
    NativeInnovationPackProfile: () => ({
      node: {
        __typename: 'InnovationPack',
        id: packId,
        url: packUrl,
        tags: ['Workshops'],
        templateCount: 1,
        about: { ...about('Workshop pack'), avatar: [] },
        links: [
          {
            __typename: 'Link',
            id: '00000000-0000-4000-8000-000000000004',
            uri: 'https://workshops.example.test/guide',
            title: 'Facilitation guide',
          },
        ],
        host: {
          __typename: 'Organization',
          id: '00000000-0000-4000-8000-000000000003',
          url: '/organization/workshops',
          about: { ...about('Workshop provider'), avatar: [] },
        },
      },
    }),
    NativeInnovationPackManage: () => {
      if (refuseManage) {
        throw new GraphQLError('Unavailable', { extensions: { code: 'UNAVAILABLE' } });
      }
      return { node: { __typename: 'InnovationPack', id: packId, can: { __typename: 'CatalogCan', update } } };
    },
    NativeInnovationPackTemplates: () => {
      if (refuseTemplates) {
        throw new GraphQLError('Unavailable', { extensions: { code: 'UNAVAILABLE' } });
      }
      return {
        templates: [
          {
            __typename: 'Template',
            id: templateId,
            kind: 'RESPONSE_DEFAULT',
            url: `${packUrl}/session`,
            tags: [],
            about: { ...about('Session outline'), card: [], classification: [] },
            scope: { __typename: 'InnovationPack', id: packId, url: packUrl, about: about('Workshop pack') },
            provider: null,
            body: null,
          },
        ],
      };
    },
    ResponseDefaultTemplateBody: () => ({
      node: {
        __typename: 'Template',
        id: templateId,
        about: {
          __typename: 'About',
          response: [{ __typename: 'AboutFacet', name: 'response_default', value: 'Plan the session' }],
        },
      },
    }),
  });
  render(
    <ApolloProvider client={fixture.client}>
      <BreadcrumbsProvider>
        <CrdInnovationPackProfilePage />
      </BreadcrumbsProvider>
    </ApolloProvider>
  );
  return fixture.requests;
}

test('loads the native pack profile and its scoped templates, and links to the provider and settings', async () => {
  const requests = renderProfile({ update: true });
  expect(await screen.findByRole('heading', { name: 'Workshop pack' })).toBeInTheDocument();
  expect(await screen.findByText('Session outline')).toBeInTheDocument();
  expect(screen.getByText('Workshops')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Facilitation guide' })).toHaveAttribute(
    'href',
    'https://workshops.example.test/guide'
  );
  expect(screen.getByRole('link', { name: 'packCard.byProvider' })).toHaveAttribute('href', '/organization/workshops');
  expect(await screen.findByRole('link', { name: 'packProfile.manage' })).toHaveAttribute(
    'href',
    `${packUrl}/settings`
  );
  expect(requests.map(({ operationName, variables }) => [operationName, variables])).toEqual([
    ['NativeInnovationPackProfile', { id: packId }],
    ['NativeInnovationPackTemplates', { id: packId }],
    ['NativeInnovationPackManage', { id: packId }],
  ]);
});

test('opens the requested template deep link for a reader without a manage affordance', async () => {
  const requests = renderProfile({ deepLink: true });
  const dialog = await screen.findByRole('dialog');
  expect(await within(dialog).findByText('Plan the session')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'packProfile.manage', hidden: true })).toBeNull();
  expect(requests.at(-1)).toMatchObject({
    operationName: 'ResponseDefaultTemplateBody',
    variables: { id: templateId },
  });
});

test('shows the scoped listing refusal while keeping the pack profile available', async () => {
  renderProfile({ refuseTemplates: true });
  expect(await screen.findByRole('heading', { name: 'Workshop pack' })).toBeInTheDocument();
  expect(await screen.findByRole('alert')).toHaveTextContent('apollo.errors.userMessages.operations.notAvailableYet');
  expect(screen.getByRole('link', { name: 'packCard.byProvider' })).toBeInTheDocument();
});

test('keeps the profile and a disabled manage control when the permissions query is unavailable', async () => {
  renderProfile({ refuseManage: true });
  expect(await screen.findByRole('heading', { name: 'Workshop pack' })).toBeInTheDocument();
  expect(await screen.findByRole('button', { name: 'packProfile.manage' })).toBeDisabled();
  expect(screen.getByRole('alert')).toHaveTextContent('apollo.errors.userMessages.operations.notAvailableYet');
  expect(await screen.findByText('Session outline')).toBeInTheDocument();
});
