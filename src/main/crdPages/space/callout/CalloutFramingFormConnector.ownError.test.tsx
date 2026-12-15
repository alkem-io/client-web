import { ApolloClient, ApolloLink, ApolloProvider, InMemoryCache, Observable } from '@apollo/client';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { describe, expect, it, vi } from 'vitest';
import {
  AuthorizationPrivilege,
  CalloutFormQuestionType,
  CalloutFormResponseMode,
  CalloutFormResponseVisibility,
  CalloutFormState,
  CalloutFramingType,
} from '@/core/apollo/generated/graphql-schema';
import type { CalloutDetailsModelExtended } from '@/domain/collaboration/callout/models/CalloutDetailsModel';

// The own-response read is the real usePostResponses over a real client: only the transport is stubbed.
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useCalloutDeletePostMutation: () => [vi.fn(), { loading: false }],
  useCalloutFormSummaryQuery: () => ({
    data: { post: { can: { readAllResponses: false, moderateResponses: false } } },
    refetch: vi.fn(),
  }),
  useCalloutFormSubmitResponseMutation: () => [vi.fn(), { loading: false }],
}));
vi.mock('@/domain/space/context/useSpace', () => ({
  useSpace: () => ({ space: { about: { profile: { displayName: 'Garden' } } } }),
}));
vi.mock('@/domain/space/hooks/useSubSpace', () => ({
  useSubSpace: () => ({ subspace: { about: { profile: { displayName: '' } } } }),
}));
vi.mock('@/domain/collaboration/callout/useCalloutDetails/useCalloutDetails', () => ({
  useCachedPost: () => ({
    content: { __typename: 'FormContent', questions: [], responseCount: 0, myResponseCount: 0 },
  }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/core/logging/sentry/log', () => ({ error: vi.fn() }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

const { CalloutFramingFormConnector } = await import('./CalloutFramingFormConnector');

const form = (id: string, responseMode: CalloutFormResponseMode) =>
  ({
    id,
    calloutsSetId: 'space-1',
    draft: false,
    authorization: { myPrivileges: [AuthorizationPrivilege.Contribute] },
    framing: {
      type: CalloutFramingType.Form,
      profile: { displayName: id },
      form: {
        id,
        title: id,
        questions: [
          { id: 'q1', prompt: 'Your name', explanation: null, type: CalloutFormQuestionType.ShortText, required: true },
        ],
        settings: {
          visibility: CalloutFormResponseVisibility.Admins,
          responseMode,
          state: CalloutFormState.Open,
        },
      },
    },
  }) as unknown as CalloutDetailsModelExtended;

const empty = (post: string) => ({
  data: {
    post: {
      __typename: 'Post',
      id: post,
      responses: {
        __typename: 'PostConnection',
        edges: [],
        pageInfo: { __typename: 'PageInfo', hasNextPage: false, endCursor: null },
        totalCount: 0,
      },
    },
  },
});
const internal = {
  data: { post: null },
  errors: [new GraphQLError('internal error', { path: ['post', 'responses'], extensions: { code: 'INTERNAL' } })],
};

/** Two form cards on one page; the own-response read of the posts in `failing` answers INTERNAL. */
const renderPage = (failing: Set<string>, mode = CalloutFormResponseMode.Single) => {
  const requests: { post: string; context: Record<string, unknown> }[] = [];
  const link = new ApolloLink(operation => {
    const post = operation.variables.post as string;
    requests.push({ post, context: operation.getContext() });
    return Observable.of(failing.has(post) ? internal : empty(post));
  });
  render(
    <ApolloProvider client={new ApolloClient({ link, cache: new InMemoryCache() })}>
      <div data-testid="broken">
        <CalloutFramingFormConnector callout={form('broken', mode)} />
      </div>
      <div data-testid="healthy">
        <CalloutFramingFormConnector callout={form('healthy', mode)} />
      </div>
    </ApolloProvider>
  );
  return {
    requests,
    broken: within(screen.getByTestId('broken')),
    healthy: within(screen.getByTestId('healthy')),
  };
};

describe('CalloutFramingFormConnector — failed own-response read (server-go#150)', () => {
  it('shows the failure inside its own card and leaves the next card usable', async () => {
    const { requests, broken, healthy } = renderPage(new Set(['broken']));

    expect(await broken.findByText('formResponses.ownLoadFailed')).toBeTruthy();
    // Not "no response yet": a single-response form offers no second submission while the lookup is unresolved.
    expect(broken.queryByRole('button', { name: 'formFillIn.submit' })).toBeNull();

    // A successful empty result is the plain fill-in, with no notice.
    expect(await healthy.findByRole('button', { name: 'formFillIn.submit' })).toBeTruthy();
    expect(healthy.queryByText('formResponses.ownLoadFailed')).toBeNull();
    await userEvent.type(healthy.getByRole('textbox'), 'Ada');
    expect((healthy.getByRole('textbox') as HTMLInputElement).value).toBe('Ada');

    // One request per card and no automatic retry; the card renders the failure, so the global toast stays silent.
    expect(requests.map(request => request.post).sort()).toEqual(['broken', 'healthy']);
    expect(requests.find(request => request.post === 'broken')?.context.skipGlobalErrorHandler).toBe(true);
  });

  it('retries only on request and returns to the fill-in once the read succeeds', async () => {
    const failing = new Set(['broken']);
    const { requests, broken } = renderPage(failing);
    const retry = await broken.findByRole('button', { name: 'formResponses.retry' });

    await userEvent.click(retry);
    await waitFor(() => expect(requests.filter(request => request.post === 'broken')).toHaveLength(2));
    expect(broken.getByText('formResponses.ownLoadFailed')).toBeTruthy();

    failing.clear();
    await userEvent.click(broken.getByRole('button', { name: 'formResponses.retry' }));
    expect(await broken.findByRole('button', { name: 'formFillIn.submit' })).toBeTruthy();
    expect(broken.queryByText('formResponses.ownLoadFailed')).toBeNull();
    expect(requests.filter(request => request.post === 'broken')).toHaveLength(3);
  });

  it('keeps the fill-in of a multiple-response form, where another submission is allowed anyway', async () => {
    const { broken } = renderPage(new Set(['broken']), CalloutFormResponseMode.Multiple);

    expect(await broken.findByText('formResponses.ownLoadFailed')).toBeTruthy();
    expect(broken.getByRole('button', { name: 'formFillIn.submit' })).toBeTruthy();
  });
});
