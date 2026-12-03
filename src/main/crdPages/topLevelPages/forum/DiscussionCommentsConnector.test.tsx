import { render } from '@testing-library/react';
import { assert, expect, test, vi } from 'vitest';

const useCrdRoomCommentsArgs = vi.fn();
vi.mock('@/main/crdPages/space/hooks/useCrdRoomComments', () => ({
  useCrdRoomComments: (args: unknown) => {
    useCrdRoomCommentsArgs(args);
    return { thread: null, commentInput: null, commentCount: 0 };
  },
}));
const onOpenChatSpy = vi.fn();
vi.mock('@/main/crdPages/topLevelPages/common/useSendMessageHandler', () => ({
  useMessageContributor: () => (contributor: { id: string }) => onOpenChatSpy(contributor.id),
}));

import { DiscussionCommentsConnector } from './DiscussionCommentsConnector';

test('a comment author hover card Message action opens a chat with that author', () => {
  // The forum reads its discussion natively: the post's comment verdict and its comments room (c2-forum).
  const discussion = {
    can: { comment: true },
    room: { id: 'room-1', messageCount: 0, can: { react: true, deleteAny: false } },
  } as Parameters<typeof DiscussionCommentsConnector>[0]['discussion'];
  render(<DiscussionCommentsConnector discussion={discussion} />);
  const call = useCrdRoomCommentsArgs.mock.lastCall;
  assert(call, 'Expected the message action to be wired');
  const { onMessageContributor } = call[0] as {
    onMessageContributor: (contributor: { id: string }) => void;
  };
  onMessageContributor({ id: 'u2' });
  expect(onOpenChatSpy).toHaveBeenCalledWith('u2');
});
