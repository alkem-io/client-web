import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import useWhiteboardGuestAccess from '@/domain/collaboration/whiteboard/hooks/useWhiteboardGuestAccess';
import { nativeWhiteboard } from '@/domain/collaboration/whiteboard/nativeWhiteboard';
import { CrdWhiteboardGuestAccessControls } from '@/main/crdPages/whiteboard/CrdWhiteboardGuestAccessControls';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => vi.fn() }));

const BOARD = '019a0000-0000-7000-8000-0000000000b1';
const SHARE_URL = `https://alkemio.test/public/whiteboard/${BOARD}`;

function setup({ share, offers }: { share: boolean; offers: string[] }) {
  const requests: { name: string; variables: Record<string, unknown> }[] = [];
  let live = [...offers];
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          const { operationName: name, variables } = operation;
          requests.push({ name, variables });
          if (name === 'CreateWhiteboardGuestOffer') {
            live = [...live, 'offer-new'];
            observer.next({
              data: { createOffer: { __typename: 'MembershipRequest', id: 'offer-new', offerToken: 'b64url-token' } },
            });
          } else if (name === 'RevokeWhiteboardGuestOffer') {
            live = live.filter(id => id !== variables.id);
            observer.next({
              data: {
                revokeOffer: {
                  __typename: 'MembershipResult',
                  request: { __typename: 'MembershipRequest', id: variables.id },
                },
              },
            });
          } else {
            observer.next({
              data: {
                node: {
                  __typename: 'Document',
                  id: BOARD,
                  offers: live.map(id => ({ __typename: 'MembershipRequest', id })),
                },
              },
            });
          }
          observer.complete();
        })
    ),
  });
  const whiteboard = nativeWhiteboard({ id: BOARD, can: { edit: true, share } }, 'Board');
  const Controls = () => (
    <CrdWhiteboardGuestAccessControls
      whiteboard={whiteboard}
      guestAccess={useWhiteboardGuestAccess({ whiteboard, guestShareUrl: SHARE_URL })}
    />
  );
  render(
    <ApolloProvider client={client}>
      <Controls />
    </ApolloProvider>
  );
  return requests;
}

const names = (requests: { name: string }[]) => requests.map(request => request.name);

describe('guest links on a whiteboard are WP-OFF1 offers', () => {
  it('switching on issues a guest-contributor offer and shows its link, token in the fragment', async () => {
    const requests = setup({ share: true, offers: [] });
    const toggle = await screen.findByRole('switch');
    expect(toggle).not.toBeChecked();
    await userEvent.click(toggle);
    expect(await screen.findByDisplayValue(`${SHARE_URL}#offer=b64url-token`)).toBeVisible();
    await waitFor(() => expect(screen.getByRole('switch')).toBeChecked());
    expect(requests.find(request => request.name === 'CreateWhiteboardGuestOffer')?.variables).toEqual({
      target: BOARD,
    });
    expect(names(requests)).toEqual(['WhiteboardGuestOffers', 'CreateWhiteboardGuestOffer', 'WhiteboardGuestOffers']);
  });

  it('switching off revokes every live offer on the whiteboard', async () => {
    const requests = setup({ share: true, offers: ['offer-1', 'offer-2'] });
    await waitFor(() => expect(screen.getByRole('switch')).toBeChecked());
    expect(screen.queryByRole('textbox')).toBeNull();
    await userEvent.click(screen.getByRole('switch'));
    await waitFor(() => expect(screen.getByRole('switch')).not.toBeChecked());
    expect(
      requests.filter(request => request.name === 'RevokeWhiteboardGuestOffer').map(request => request.variables)
    ).toEqual([{ id: 'offer-1' }, { id: 'offer-2' }]);
  });

  it('is not offered without PUBLIC_SHARE, as legacy gated it, and reads nothing', () => {
    const requests = setup({ share: false, offers: [] });
    expect(screen.queryByTestId('guest-access-section')).toBeNull();
    expect(requests).toEqual([]);
  });
});
