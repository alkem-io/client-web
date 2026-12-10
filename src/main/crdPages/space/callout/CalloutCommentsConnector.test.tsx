import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { CalloutCommentsConnector } from './CalloutCommentsConnector';

const roomId = '34f0ddec-d2ea-4e69-a876-5d7bc956c141';
const matrixRoomId = `!${roomId}:matrix.example.test`;
const { harness, client, timeline, notify, acceptSentEvent } = vi.hoisted(() => ({
  harness: { authenticated: false, prepared: true },
  client: {
    sendEvent: vi.fn(),
    getUserId: () => '@reader:matrix.example.test',
    getMediaConfig: vi.fn().mockResolvedValue({}),
  },
  timeline: vi.fn(() => ({
    loading: false,
    unavailable: false,
    acceptSentEvent,
    messages: [
      {
        eventId: '$existing',
        sender: '@reader:matrix.example.test',
        body: 'Existing comment',
        timestamp: 5,
        reactions: [],
      },
    ],
  })),
  notify: vi.fn(),
  acceptSentEvent: vi.fn(),
}));

vi.mock('@/core/apollo/generated/apollo-hooks', () => ({}));
vi.mock('@apollo/client', () => ({ useApolloClient: () => ({ cache: { identify: vi.fn(), modify: vi.fn() } }) }));
vi.mock('@/core/foundation/NativeFoundationProvider', () => ({
  useNativeFoundation: () => ({
    data: {
      viewer: {
        session: { authenticated: harness.authenticated },
        actor: harness.authenticated ? { id: 'reader', about: { displayName: 'Reader' } } : null,
      },
    },
  }),
}));
vi.mock('@/core/matrix/activeClient', () => ({
  useMatrixClient: () => (harness.authenticated && harness.prepared ? client : null),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/main/userMessaging/matrix/useNativeRoomTimeline', () => ({ useNativeRoomTimeline: timeline }));
vi.mock('@/main/userMessaging/matrix/useActorProfiles', () => ({ useActorProfiles: () => new Map() }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/main/crdPages/space/hooks/useMentionableContributors', () => ({
  useMentionableContributors: () => ({ searchMentions: async () => [], mentionedUsers: () => [] }),
}));

const room = {
  id: roomId,
  messagesCount: 1,
  messages: [],
  vcInteractions: [],
  authorization: { myPrivileges: [AuthorizationPrivilege.CreateMessage] },
};

beforeEach(() => {
  vi.clearAllMocks();
  harness.authenticated = false;
  harness.prepared = true;
});

it.each([false, true])('reads history and uses the Matrix composer only when signed in (%s)', async authenticated => {
  harness.authenticated = authenticated;
  client.sendEvent.mockResolvedValue({ event_id: '$sent' });
  const consoleError = vi.spyOn(console, 'error');
  try {
    render(<CalloutCommentsConnector roomId={roomId} roomData={room} open={true} />);
    expect(timeline).toHaveBeenCalledWith(roomId);
    expect(screen.getByText('Existing comment')).toBeVisible();
    if (authenticated) {
      const input = screen.getByRole('textbox', { name: 'comments.addComment' });
      expect(screen.getByRole('button', { name: 'comments.mention' })).toBeEnabled();
      expect(screen.queryByText('tabs.unavailable', { exact: false })).not.toBeInTheDocument();
      fireEvent.change(input, { target: { value: 'Via Matrix' } });
      fireEvent.click(screen.getByRole('button', { name: 'comments.send' }));
      await waitFor(() => expect(input).toHaveValue(''));
      expect(client.sendEvent).toHaveBeenCalledExactlyOnceWith(matrixRoomId, null, 'm.room.message', {
        msgtype: 'm.text',
        body: 'Via Matrix',
      });
      expect(acceptSentEvent).toHaveBeenCalledExactlyOnceWith({
        eventId: '$sent',
        type: 'm.room.message',
        sender: client.getUserId(),
        timestamp: expect.any(Number),
        content: { msgtype: 'm.text', body: 'Via Matrix' },
      });
    } else {
      expect(screen.getByText('comments.signInToComment')).toBeVisible();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      expect(client.sendEvent).not.toHaveBeenCalled();
      expect(acceptSentEvent).not.toHaveBeenCalled();
    }
    expect(consoleError).not.toHaveBeenCalled();
  } finally {
    consoleError.mockRestore();
  }
});

it.each([
  {
    name: 'connecting',
    prepared: false,
    loading: true,
    unavailable: false,
    canComment: true,
    label: 'comments.loading',
    count: '',
  },
  {
    name: 'session unavailable',
    prepared: false,
    loading: false,
    unavailable: true,
    canComment: true,
    label: 'comments.unavailable',
    count: '',
  },
  {
    name: 'history unavailable',
    prepared: true,
    loading: false,
    unavailable: true,
    canComment: true,
    label: 'comments.unavailable',
    count: '',
  },
  {
    name: 'empty with write access',
    prepared: true,
    loading: false,
    unavailable: false,
    canComment: true,
    label: 'comments.empty',
    count: '0',
  },
  {
    name: 'empty with a refusal',
    prepared: true,
    loading: false,
    unavailable: false,
    canComment: false,
    label: 'comments.empty',
    count: '0',
  },
])(
  'shows $name without reporting a connection failure as a permission denial',
  ({ prepared, loading, unavailable, canComment, label, count }) => {
    harness.authenticated = true;
    harness.prepared = prepared;
    timeline.mockReturnValueOnce({ messages: [], loading, unavailable, acceptSentEvent });
    const consoleError = vi.spyOn(console, 'error');
    try {
      render(
        <CalloutCommentsConnector
          roomId={roomId}
          open={true}
          roomData={{
            ...room,
            messagesCount: 0,
            authorization: { myPrivileges: canComment ? [AuthorizationPrivilege.CreateMessage] : [] },
          }}
        >
          {({ thread, commentInput, commentCount }) => (
            <>
              <output aria-label="comment count">{commentCount}</output>
              {thread}
              {commentInput}
            </>
          )}
        </CalloutCommentsConnector>
      );
      const messages = screen.getAllByText(label);
      expect(messages).toHaveLength(loading || unavailable ? 2 : 1);
      for (const message of messages) expect(message).toBeVisible();
      expect(screen.getByLabelText('comment count').textContent).toBe(count);
      expect(Boolean(screen.queryByText('comments.cantComment'))).toBe(!canComment);
      expect(Boolean(screen.queryByRole('textbox'))).toBe(prepared && canComment && !unavailable);
      expect(consoleError).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  }
);
