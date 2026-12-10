import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { pendingSpaceRequest } from '@/main/crdPages/dashboard/dashboardPendingTestData';
import CrdUserMembershipTab from '../CrdUserMembershipTab';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ userModel: { id: 'user-1' } }),
}));
vi.mock('../../../useUserPageRouteContext', () => ({ default: () => ({ userId: 'user-1' }) }));
vi.mock('@/domain/community/userCurrent/native/useNativeUserSettings', async importOriginal => ({
  ...(await importOriginal<typeof import('@/domain/community/userCurrent/native/useNativeUserSettings')>()),
  useNativeUserSettingsFace: () => ({ loading: false }),
  useNativeUserSettingsWriter: () => ({ updateUserSettings: vi.fn() }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useV2UserMembershipsTabQuery: () => ({ data: { node: { memberships: [] } }, loading: false }),
}));

test('withdrawing from membership settings removes the request and refreshes the affected Space', async () => {
  const request = pendingSpaceRequest('application-1', {}, { state: 'NEW', availableEvents: ['cancel'] });
  const called = vi.fn();
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          called(operation.operationName, operation.variables);
          switch (operation.operationName) {
            case 'V2PendingMemberships':
              observer.next({
                data: {
                  viewer: {
                    __typename: 'Viewer',
                    id: 'user-1',
                    pendingInvitations: [],
                    pendingApplications: [request],
                  },
                },
              });
              break;
            case 'RespondToMembershipRequest':
              observer.next({
                data: {
                  respondToRequest: {
                    request: {
                      __typename: 'MembershipRequest',
                      id: request.id,
                      state: 'CANCELLED',
                      availableEvents: [],
                    },
                  },
                },
              });
              break;
            case 'SpacePage':
              observer.next({ data: { node: null } });
              break;
            default:
              observer.error(new Error(`Unexpected operation: ${operation.operationName}`));
          }
          observer.complete();
        })
    ),
  });

  render(
    <ApolloProvider client={client}>
      <MemoryRouter>
        <CrdUserMembershipTab />
      </MemoryRouter>
    </ApolloProvider>
  );

  fireEvent.click(await screen.findByRole('button', { name: 'user.membership.pendingApplications.title' }));
  fireEvent.click(await screen.findByRole('button', { name: 'pendingMemberships.withdraw.action' }));
  fireEvent.click(await screen.findByRole('button', { name: 'pendingMemberships.withdraw.confirm' }));

  expect(await screen.findByText('user.membership.pendingApplications.empty')).toBeVisible();
  await waitFor(() => {
    expect(called).toHaveBeenCalledWith('RespondToMembershipRequest', { id: request.id, event: 'cancel' });
    expect(called).toHaveBeenCalledWith('SpacePage', { space: request.resource.id, withSpace: true });
  });
});
