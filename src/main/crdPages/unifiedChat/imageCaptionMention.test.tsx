import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ChatMessageBubble } from '@/crd/components/chat/ChatMessageBubble';
import { projectMessages } from '@/main/userMessaging/matrix/matrixEvents';
import { toConversationMessage } from '@/main/userMessaging/matrix/toConversationMessage';
import { mapMessageToChatMessage } from './dataMapper';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/crd/primitives/avatar');

const host = 'matrix.test';
const ann = '0b6f2c1e-5d0e-4c58-9d55-0d5f6f1f6a11';

// Alkemio's chat composer sends text and files as separate messages; other Matrix clients send a caption.
it('an image caption from another Matrix client shows its mention as a chip to the current name and profile', () => {
  const [received] = projectMessages(
    [
      {
        eventId: '$image',
        type: 'm.room.message',
        sender: `@bob:${host}`,
        timestamp: 1,
        content: {
          msgtype: 'm.image',
          url: `mxc://${host}/file-1`,
          filename: 'photo.png',
          info: { mimetype: 'image/png' },
          body: 'hi Ann',
          format: 'org.matrix.custom.html',
          formatted_body: `hi <a href="https://matrix.to/#/@${ann}:${host}">Ann</a>`,
          'm.mentions': { user_ids: [`@${ann}:${host}`] },
        },
      },
    ],
    host
  );
  const message = toConversationMessage(received, {
    members: [],
    otherProfiles: new Map(),
    mentionProfiles: new Map([[ann, { displayName: 'Ann Now', url: '/user/ann' }]]),
  });
  render(
    <ChatMessageBubble
      message={mapMessageToChatMessage(message, { currentUserId: undefined, loadedMessages: new Map() })}
    />
  );

  expect(screen.getByRole('list', { name: 'messageAttachments.listLabel' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '@Ann Now' })).toHaveAttribute('href', '/user/ann');
});
