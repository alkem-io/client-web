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
const image = { msgtype: 'm.image', url: `mxc://${host}/file-1`, info: { mimetype: 'image/png' } };

/** Renders the one message the events make, sent in this order by Bob. */
const renderReceived = (...contents: Record<string, unknown>[]) => {
  const received = projectMessages(
    contents.map((content, index) => ({
      eventId: `$event-${index}`,
      type: 'm.room.message',
      sender: `@bob:${host}`,
      timestamp: index + 1,
      content,
    })),
    host
  );
  expect(received).toHaveLength(1);
  const message = toConversationMessage(received[0], {
    members: [],
    otherProfiles: new Map(),
    mentionProfiles: new Map([[ann, { displayName: 'Ann Now', url: '/user/ann' }]]),
  });
  return render(
    <ChatMessageBubble
      message={mapMessageToChatMessage(message, { currentUserId: undefined, loadedMessages: new Map() })}
    />
  );
};
const media = () => screen.getByRole('list', { name: 'messageAttachments.listLabel' });
const isBelowMedia = (element: Element) =>
  Boolean(media().compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING);

it('an image caption shows below its image, with its mention as a chip to the current name and profile', () => {
  renderReceived({
    ...image,
    filename: 'photo.png',
    body: 'hi Ann',
    format: 'org.matrix.custom.html',
    formatted_body: `hi <a href="https://matrix.to/#/@${ann}:${host}">Ann</a>`,
    'm.mentions': { user_ids: [`@${ann}:${host}`] },
  });

  const chip = screen.getByRole('link', { name: '@Ann Now' });
  expect(chip).toHaveAttribute('href', '/user/ann');
  expect(isBelowMedia(chip)).toBe(true);
});

it('a plain caption is formatted as a normal message is', () => {
  renderReceived({ ...image, filename: 'photo.png', body: 'look **here**' });
  expect(isBelowMedia(screen.getByText('here', { selector: 'strong' }))).toBe(true);
});

it.each([
  ['the filename as body', { filename: 'photo.png', body: 'photo.png' }],
  ['a body and no filename', { body: 'photo.png' }],
  ['an empty body', { filename: 'photo.png', body: '' }],
])('an image with %s shows no caption', (_name, content) => {
  const { container } = renderReceived({ ...image, ...content });
  expect(media()).toBeInTheDocument();
  // The text bubble.
  expect(container.querySelector('.rounded-2xl')).not.toBeInTheDocument();
});

it('a caption edited in another client changes the text and keeps the image', () => {
  renderReceived(
    { ...image, filename: 'photo.png', body: 'before' },
    {
      ...image,
      filename: 'photo.png',
      body: '* after',
      'm.new_content': { ...image, filename: 'photo.png', body: 'after' },
      'm.relates_to': { rel_type: 'm.replace', event_id: '$event-0' },
    }
  );
  expect(screen.queryByText('before')).not.toBeInTheDocument();
  expect(isBelowMedia(screen.getByText('after'))).toBe(true);
});
