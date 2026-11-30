import { render } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { CommentsWithMessagesModel } from '@/domain/communication/room/models/CommentsWithMessagesModel';

// Upstream #10570's forwarding case, on the native connector (the room's lifetime is its `open` prop).
const useCrdRoomCommentsArgs = vi.fn();
vi.mock('../hooks/useCrdRoomComments', () => ({
  useCrdRoomComments: (args: unknown) => {
    useCrdRoomCommentsArgs(args);
    return { thread: null, commentInput: null, commentCount: 0 };
  },
}));

import { CalloutCommentsConnector } from './CalloutCommentsConnector';

test('forwards onMessageContributor to the shared room-comments hook', () => {
  const onMessageContributor = vi.fn();
  const roomData = { id: 'room-1', messages: [] } as unknown as CommentsWithMessagesModel;
  render(
    <CalloutCommentsConnector
      roomId="room-1"
      roomData={roomData}
      open={true}
      onMessageContributor={onMessageContributor}
    />
  );
  expect(useCrdRoomCommentsArgs).toHaveBeenCalledWith(expect.objectContaining({ onMessageContributor }));
});
