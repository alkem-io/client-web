import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AuthorizationPrivilege,
  CalloutFormQuestionType,
  CalloutFormResponseMode,
  CalloutFormResponseVisibility,
  CalloutFormState,
  CalloutFramingType,
} from '@/core/apollo/generated/graphql-schema';
import type { CalloutDetailsModelExtended } from '@/domain/collaboration/callout/models/CalloutDetailsModel';
import { hasSentinel, revealSentinels } from '@/test/sentinels';

const hoisted = vi.hoisted(() => ({
  fetchMore: vi.fn(),
  refetch: vi.fn(),
  remove: vi.fn(),
  reviewQueryOptions: [] as unknown[],
  query: vi.fn(),
  refetchOwnResponses: vi.fn(),
}));

// A form response: a child post of the form, its answers the FormResponseContent snapshot.
const makeResponse = (index: number) => ({
  id: `r${index}`,
  createdAt: new Date(2026, 0, 1 + (index % 28)).toISOString(),
  author: { id: `u${index}`, actorType: 'user', url: '/u', about: { displayName: `User ${index}`, avatar: [] } },
  content: {
    __typename: 'FormResponseContent',
    answers: [{ questionID: 'q1', prompt: 'Your name', type: 'short_text', text: `Name ${index}` }],
  },
});

const page = (from: number, count: number, hasNextPage: boolean, total: number) => ({
  post: {
    id: 'form-1',
    responses: {
      edges: Array.from({ length: count }, (_, i) => ({ node: makeResponse(from + i) })),
      pageInfo: { hasNextPage, endCursor: hasNextPage ? `cursor-${from + count}` : null },
      totalCount: total,
    },
  },
});

vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  // a form response is a post under the form: withdrawing it deletes that post
  useCalloutDeletePostMutation: () => [hoisted.remove, { loading: false }],
  // the form post's read-all and moderation verdicts
  useCalloutFormSummaryQuery: () => ({
    data: { post: { id: 'form-1', can: { readAllResponses: true, moderateResponses: true } } },
    refetch: hoisted.refetch,
  }),
  useCalloutFormResponsePageQuery: (options: { skip?: boolean }) => {
    hoisted.reviewQueryOptions.push(options);
    return {
      data: options.skip ? undefined : page(0, 50, true, 120),
      loading: false,
      refetch: hoisted.refetch,
      fetchMore: hoisted.fetchMore,
    };
  },
  useCalloutFormResponsePageLazyQuery: () => [vi.fn()],
  useCalloutFormSubmitResponseMutation: () => [vi.fn(), { loading: false }],
}));
vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useApolloClient: () => ({ query: hoisted.query }),
}));
vi.mock('@/domain/space/context/useSpace', () => ({
  useSpace: () => ({ space: { about: { profile: { displayName: 'Garden' } } } }),
}));
vi.mock('@/domain/space/hooks/useSubSpace', () => ({
  useSubSpace: () => ({ subspace: { about: { profile: { displayName: '' } } } }),
}));
// The native side of the restored form: the post's FormContent, the page tree's own responses and the viewer.
vi.mock('@/domain/collaboration/callout/useCalloutDetails/useCalloutDetails', () => ({
  useCachedPost: () => ({
    content: { __typename: 'FormContent', questions: [], responseCount: 120, myResponseCount: 0 },
  }),
}));
vi.mock('@/domain/space/hooks/useSpacePage', () => ({
  usePostResponses: () => ({ responses: [], complete: true, notServed: false, refetch: hoisted.refetchOwnResponses }),
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ userModel: { id: 'viewer' } }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/core/logging/sentry/log', () => ({ error: vi.fn() }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

const { CalloutFramingFormConnector } = await import('./CalloutFramingFormConnector');

const callout = {
  id: 'callout-1',
  calloutsSetId: 'space-1',
  draft: false,
  authorization: { myPrivileges: [AuthorizationPrivilege.Contribute] },
  framing: {
    type: CalloutFramingType.Form,
    profile: { displayName: 'Intake' },
    form: {
      id: 'form-1',
      questions: [
        { id: 'q1', prompt: 'Your name', explanation: null, type: CalloutFormQuestionType.ShortText, required: true },
      ],
      settings: {
        visibility: CalloutFormResponseVisibility.Admins,
        responseMode: CalloutFormResponseMode.Single,
        state: CalloutFormState.Open,
      },
    },
  },
} as unknown as CalloutDetailsModelExtended;

beforeEach(() => {
  vi.clearAllMocks();
  hoisted.reviewQueryOptions.length = 0;
  hoisted.remove.mockResolvedValue({ data: {} });
  hoisted.refetch.mockResolvedValue(undefined);
  hoisted.query.mockResolvedValue({ data: {} });
  hoisted.refetchOwnResponses.mockResolvedValue([]);
});

describe('CalloutFramingFormConnector — review dialog', () => {
  it('does not load the responses until the dialog is opened', () => {
    render(<CalloutFramingFormConnector callout={callout} />);
    expect(hoisted.reviewQueryOptions.every(o => (o as { skip?: boolean }).skip)).toBe(true);
  });

  it('opens with the first page, loads the next page by cursor and appends it', async () => {
    hoisted.fetchMore.mockResolvedValue({ data: page(50, 50, true, 120) });
    render(<CalloutFramingFormConnector callout={callout} />);

    await userEvent.click(screen.getByRole('button', { name: 'formResponses.viewAction' }));
    expect(await screen.findAllByRole('row')).toHaveLength(51);

    await revealSentinels();

    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(101));
    expect(hoisted.fetchMore).toHaveBeenCalledWith({ variables: { id: 'form-1', first: 50, after: 'cursor-50' } });
    await waitFor(() => expect(hasSentinel()).toBe(true));
  });

  it('opens a single response and deletes it after confirming, then reloads from page one', async () => {
    render(<CalloutFramingFormConnector callout={callout} />);
    await userEvent.click(screen.getByRole('button', { name: 'formResponses.viewAction' }));
    await screen.findAllByRole('row');

    await userEvent.click(screen.getAllByRole('button', { name: 'formResponses.open' })[0]);
    expect(await screen.findByText('formResponses.singleTitle')).toBeInTheDocument();
    expect(screen.getAllByText('Name 0').length).toBeGreaterThan(0);

    await userEvent.click(screen.getByRole('button', { name: 'formResponses.delete' }));
    const confirm = await screen.findByRole('alertdialog');
    await userEvent.click(within(confirm).getByRole('button', { name: 'formResponses.deleteConfirm.confirm' }));

    await waitFor(() =>
      expect(hoisted.remove).toHaveBeenCalledWith(expect.objectContaining({ variables: { id: 'r0' } }))
    );
    // The deletion reloads the viewer’s own responses and the summary.
    await waitFor(() => expect(hoisted.refetchOwnResponses).toHaveBeenCalledOnce());
    expect(hoisted.refetch).toHaveBeenCalled();
  });

  it('enables the CSV export once the review holds responses', async () => {
    render(<CalloutFramingFormConnector callout={callout} />);
    await userEvent.click(screen.getByRole('button', { name: 'formResponses.viewAction' }));
    await screen.findAllByRole('row');
    expect(screen.getByRole('button', { name: 'formResponses.exportCsv' })).toBeEnabled();
  });
});
