import { ApolloProvider } from '@apollo/client';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { useV2UserAccountTabQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { createV2ApolloLifetime } from '@/core/apollo/v2/createV2ApolloClient';
import NoIdentityRedirect from '@/core/routing/NoIdentityRedirect';
import { NativeCurrentUserProvider } from '@/domain/community/userCurrent/native/NativeCurrentUserProvider';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { memberContext, memberFoundationTestData } from './foundationTestData';
import { NativeFoundationProvider, useNativeFoundation } from './NativeFoundationProvider';

vi.mock('@/core/auth/authentication/hooks/useAuthenticationContext', () => ({
  useAuthenticationContext: () => ({ loading: false, isAuthenticated: true }),
}));

function AccountRead() {
  const { userModel } = useCurrentUserContext();
  const { data } = useV2UserAccountTabQuery({ variables: { id: userModel?.id ?? '' }, skip: !userModel });
  return <output>{data?.node?.id ?? 'Account loading'}</output>;
}

function RefreshViewer() {
  const { refetch } = useNativeFoundation();
  // MatrixSession requests this same viewer refresh when its session ends.
  return (
    <button type="button" onClick={() => void refetch()}>
      Refresh viewer
    </button>
  );
}

it('keeps the in-flight Account read when the admitted viewer refreshes', async () => {
  const fixture = memberFoundationTestData();
  const accountReads: { variables: unknown; signal?: AbortSignal | null }[] = [];
  const account = Promise.withResolvers<void>();
  const viewer = Promise.withResolvers<void>();
  let viewerReads = 0;
  vi.stubGlobal('fetch', async (_url: RequestInfo | URL, options: RequestInit) => {
    const { operationName, variables } = JSON.parse(String(options.body));
    let data: unknown;
    if (operationName === 'V2Foundation') {
      if (++viewerReads > 1) await viewer.promise;
      data = fixture;
    } else if (operationName === 'V2UserAccountTab') {
      accountReads.push({ variables, signal: options.signal });
      await account.promise;
      data = { node: { __typename: 'User', id: fixture.viewer.id, account: null } };
    } else {
      throw new Error(`Unexpected read ${operationName}`);
    }
    return new Response(JSON.stringify({ data, extensions: { requestContext: memberContext } }), {
      headers: { 'Content-Type': 'application/json' },
    });
  });
  const { client } = createV2ApolloLifetime('/graphql').getSnapshot();
  const view = render(
    <ApolloProvider client={client}>
      <MemoryRouter initialEntries={['/user/me/settings/account']}>
        <NativeFoundationProvider>
          <NativeCurrentUserProvider>
            <RefreshViewer />
            <NoIdentityRedirect>
              <AccountRead />
            </NoIdentityRedirect>
          </NativeCurrentUserProvider>
        </NativeFoundationProvider>
      </MemoryRouter>
    </ApolloProvider>
  );

  try {
    await screen.findByText('Account loading');
    await waitFor(() => expect(accountReads).toHaveLength(1));

    fireEvent.click(screen.getByRole('button', { name: 'Refresh viewer' }));
    await waitFor(() => expect(viewerReads).toBe(2));
    expect(screen.getByText('Account loading')).toBeInTheDocument();
    expect(accountReads[0]?.signal?.aborted).toBe(false);

    // Account completes even while the viewer response is held.
    await act(async () => account.resolve());
    expect(await screen.findByText(fixture.viewer.id)).toBeInTheDocument();
    await act(async () => viewer.resolve());
    expect(screen.getByText(fixture.viewer.id)).toBeInTheDocument();
    expect(accountReads.map(({ variables }) => variables)).toEqual([{ id: fixture.viewer.id }]);
  } finally {
    account.resolve();
    viewer.resolve();
    view.unmount();
    client.stop();
    vi.unstubAllGlobals();
  }
});
