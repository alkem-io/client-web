import { ApolloClient, ApolloLink, ApolloProvider, InMemoryCache, Observable } from '@apollo/client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { V2PendingMembershipsDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type { V2PendingMembershipsQuery } from '@/core/apollo/generated-v2/graphql-schema';
import {
  PendingMembershipsDialogProvider,
  PendingMembershipsDialogType,
  usePendingMembershipsDialog,
} from '@/domain/community/pendingMembership/PendingMembershipsDialogContext';
import CrdPendingMembershipsDialog, {
  classifyInvitations,
  resolveInvitationSpaceUri,
} from './CrdPendingMembershipsDialog';
import { pendingSpaceRequest } from './dashboardPendingTestData';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, values?: { name?: string; space?: string }) =>
      values?.name ? `${values.name} @ ${values.space}` : (values?.space ?? key),
    i18n: { language: 'en' },
  }),
}));
const notify = vi.hoisted(() => vi.fn());
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ isAuthenticated: true }),
}));
vi.mock('@/crd/components/dashboard/InvitationDetailDialog', () => ({
  InvitationDetailDialog: ({ open, title, onAccept }: { open: boolean; title: string; onAccept: () => void }) =>
    open
      ? createElement(
          'div',
          null,
          createElement('h2', null, title),
          createElement('button', { type: 'button', onClick: onAccept }, 'Accept invitation')
        )
      : null,
}));

// MembershipRequest.actor.actorType is the invited actor's type (user | organization | virtual_contributor).
type Fixture = { id: string; actor: { actorType: string } | null };

const invitation = (id: string, actorType: string): Fixture => ({ id, actor: { actorType } });

describe('classifyInvitations (T014 — three buckets)', () => {
  it('splits a mixed list into user / organization / virtualContributor buckets', () => {
    const invitations = [
      invitation('u1', 'user'),
      invitation('o1', 'organization'),
      invitation('vc1', 'virtual_contributor'),
      invitation('u2', 'user'),
    ];

    const { userInvitations, organizationInvitations, virtualContributorInvitations } =
      classifyInvitations(invitations);

    expect(userInvitations?.map(i => i.id)).toEqual(['u1', 'u2']);
    expect(organizationInvitations?.map(i => i.id)).toEqual(['o1']);
    expect(virtualContributorInvitations?.map(i => i.id)).toEqual(['vc1']);
  });

  it('passes undefined through unchanged in every bucket', () => {
    const { userInvitations, organizationInvitations, virtualContributorInvitations } = classifyInvitations(undefined);
    expect(userInvitations).toBeUndefined();
    expect(organizationInvitations).toBeUndefined();
    expect(virtualContributorInvitations).toBeUndefined();
  });
});

describe('resolveInvitationSpaceUri (T014 — org accept does not navigate)', () => {
  it('returns the space url for a user invitation', () => {
    expect(resolveInvitationSpaceUri('user', '/space/green-energy')).toBe('/space/green-energy');
  });

  it('returns undefined for an organization invitation — accept returns to the list, no navigation', () => {
    expect(resolveInvitationSpaceUri('organization', '/space/green-energy')).toBeUndefined();
  });

  it('returns undefined for a virtual contributor invitation (existing behavior, unchanged)', () => {
    expect(resolveInvitationSpaceUri('virtual_contributor', '/space/green-energy')).toBeUndefined();
  });

  it('returns undefined when the space has no route for the viewer', () => {
    expect(resolveInvitationSpaceUri('user', null)).toBeUndefined();
  });
});

it('loads a direct invitation detail when the cached pending list does not include it', async () => {
  const cached: V2PendingMembershipsQuery = {
    viewer: { __typename: 'Viewer', id: 'viewer', pendingInvitations: [], pendingApplications: [] },
  };
  const request = pendingSpaceRequest('fresh-invitation', {}, { availableEvents: ['accept', 'reject'] });
  const cache = new InMemoryCache();
  cache.writeQuery({ query: V2PendingMembershipsDocument, data: cached });
  const reads = vi.fn();
  const client = new ApolloClient({
    cache,
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          if (operation.operationName === 'V2PendingMemberships') {
            reads();
            observer.next({ data: { viewer: { ...cached.viewer, pendingInvitations: [request] } } });
          } else {
            expect(operation.operationName).toBe('SpaceGuidelines');
            observer.next({ data: { node: null } });
          }
          observer.complete();
        })
    ),
  });
  function OpenFromInbox() {
    const { setOpenDialog } = usePendingMembershipsDialog();
    return createElement(
      'button',
      {
        type: 'button',
        onClick: () => setOpenDialog({ type: PendingMembershipsDialogType.InvitationView, invitationId: request.id }),
      },
      'Open invitation'
    );
  }
  const mounted = render(
    createElement(ApolloProvider, {
      client,
      children: createElement(
        MemoryRouter,
        null,
        createElement(PendingMembershipsDialogProvider, {
          children: [
            createElement(OpenFromInbox, { key: 'open' }),
            createElement(CrdPendingMembershipsDialog, { key: 'dialog' }),
          ],
        })
      ),
    })
  );
  try {
    expect(reads).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Open invitation' }));
    expect(await screen.findByRole('heading', { name: 'A Space' })).toBeVisible();
    expect(reads).toHaveBeenCalledTimes(1);
  } finally {
    mounted.unmount();
    client.stop();
  }
});

it('lets the applicant withdraw a cancellable Space application and removes it from the list', async () => {
  const request = pendingSpaceRequest('application-1', {}, { availableEvents: ['cancel'] });
  const pending = {
    viewer: { __typename: 'Viewer', id: 'viewer', pendingInvitations: [], pendingApplications: [request] },
  };
  const writes = vi.fn();
  const client = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          if (operation.operationName === 'V2PendingMemberships') {
            observer.next({ data: pending });
          } else if (operation.operationName === 'SpacePage') {
            observer.next({ data: { node: null } });
          } else {
            writes(operation.operationName, operation.variables);
            observer.next({
              data: {
                respondToRequest: {
                  request: { __typename: 'MembershipRequest', id: request.id, state: 'CANCELLED', availableEvents: [] },
                },
              },
            });
          }
          observer.complete();
        })
    ),
  });

  function OpenList() {
    const { setOpenDialog } = usePendingMembershipsDialog();
    return createElement(
      'button',
      {
        type: 'button',
        onClick: () => setOpenDialog({ type: PendingMembershipsDialogType.PendingMembershipsList }),
      },
      'Open pending memberships'
    );
  }

  render(
    createElement(ApolloProvider, {
      client,
      children: createElement(
        MemoryRouter,
        null,
        createElement(
          PendingMembershipsDialogProvider,
          null,
          createElement(OpenList),
          createElement(CrdPendingMembershipsDialog)
        )
      ),
    })
  );
  fireEvent.click(screen.getByRole('button', { name: 'Open pending memberships' }));
  fireEvent.click(await screen.findByRole('button', { name: 'pendingMemberships.withdraw.action' }));
  fireEvent.click(await screen.findByRole('button', { name: 'pendingMemberships.withdraw.confirm' }));

  await waitFor(() => {
    expect(writes).toHaveBeenCalledExactlyOnceWith('RespondToMembershipRequest', { id: request.id, event: 'cancel' });
    expect(screen.queryByRole('button', { name: 'pendingMemberships.withdraw.action' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'pendingMemberships.applicationAriaLabel' })).not.toBeInTheDocument();
  });
});

it('groups account-owned VC invitations by actor, names the contributor and confirms successful acceptance', async () => {
  notify.mockClear();
  const request = {
    ...pendingSpaceRequest(
      'vc-invitation',
      {},
      {
        actor: {
          __typename: 'Agent',
          id: 'my-vc',
          actorType: 'virtual_contributor',
          about: { displayName: 'Workshop guide' },
        },
        availableEvents: ['accept'],
      }
    ),
    language: null,
  };
  let accepted = false;
  const writes = vi.fn();
  const client = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          if (operation.operationName === 'V2PendingMemberships') {
            observer.next({
              data: {
                viewer: {
                  __typename: 'Viewer',
                  id: 'viewer',
                  pendingInvitations: accepted ? [] : [request],
                  pendingApplications: [],
                },
              },
            });
          } else if (operation.operationName === 'V2RespondToRequest') {
            writes(operation.variables);
            accepted = true;
            observer.next({
              data: {
                respondToRequest: {
                  request: {
                    __typename: 'MembershipRequest',
                    id: request.id,
                    state: 'ACCEPTED',
                    availableEvents: [],
                    withheldRoles: [],
                  },
                },
              },
            });
          } else if (operation.operationName === 'V2DashboardFeedSpaces') {
            observer.next({ data: { spaces: { edges: [], pageInfo: { hasNextPage: false, endCursor: null } } } });
          } else {
            observer.next({ data: { node: null } });
          }
          observer.complete();
        })
    ),
  });
  function OpenList() {
    const { setOpenDialog } = usePendingMembershipsDialog();
    return createElement(
      'button',
      { type: 'button', onClick: () => setOpenDialog({ type: PendingMembershipsDialogType.PendingMembershipsList }) },
      'Open VC invitations'
    );
  }
  const mounted = render(
    createElement(ApolloProvider, {
      client,
      children: createElement(
        MemoryRouter,
        null,
        createElement(
          PendingMembershipsDialogProvider,
          null,
          createElement(OpenList),
          createElement(CrdPendingMembershipsDialog)
        )
      ),
    })
  );
  try {
    fireEvent.click(screen.getByRole('button', { name: 'Open VC invitations' }));
    expect(await screen.findByText('pendingMemberships.vcInvitationsSection')).toBeVisible();
    fireEvent.click(await screen.findByRole('button', { name: /Workshop guide/ }));
    expect(await screen.findByRole('heading', { name: 'Workshop guide @ A Space' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Accept invitation' }));
    await waitFor(() => expect(writes).toHaveBeenCalledWith({ id: request.id, event: 'ACCEPT' }));
    await waitFor(() => expect(notify).toHaveBeenCalledWith('pendingMemberships.vcAccepted', 'success'));
  } finally {
    mounted.unmount();
    client.stop();
  }
});
