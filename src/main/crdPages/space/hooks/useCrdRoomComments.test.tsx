import { InMemoryCache } from '@apollo/client';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { ActorType, AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { projectMessages, type RawEvent } from '@/main/userMessaging/matrix/matrixEvents';
import { useCrdRoomComments } from './useCrdRoomComments';

const host = 'matrix.test';
const roomId = '34f0ddec-d2ea-4e69-a876-5d7bc956c141';
const matrixRoomId = `!${roomId}:${host}`;
const sender = `@reader:${host}`;
const client = {
  getUserId: () => sender,
  sendEvent: vi.fn(),
  redactEvent: vi.fn(),
  getMediaConfig: vi.fn(),
  http: { authedRequest: vi.fn() },
};
const baseEvent = (eventId: string, body: string): RawEvent => ({
  eventId,
  type: 'm.room.message',
  sender,
  timestamp: 1,
  content: { msgtype: 'm.text', body },
});
const seeded = [baseEvent('$root', 'First comment'), baseEvent('$other', 'Other comment')];
const notify = vi.fn();
const harness = vi.hoisted(() => ({
  events: undefined as RawEvent[] | undefined,
  profiles: new Map<string, { displayName: string; url?: string; kind?: string; canMessage?: boolean }>(),
  profileArgs: vi.fn(),
  truncated: false,
  loadMedia: undefined as ((id: string, signal: AbortSignal, rendition?: 'screen') => Promise<Blob>) | undefined,
}));
// A real cache, so the test reads the room's count the way every card and dialog does.
const cache = new InMemoryCache();
const cachedCount = () => (cache.extract()[`Room:${roomId}`] as { messageCount: number }).messageCount;

vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useApolloClient: () => ({ cache }),
}));
vi.mock('@/core/matrix/activeClient', () => ({ useMatrixClient: () => client }));
vi.mock('@/core/foundation/NativeFoundationProvider', () => ({
  useNativeFoundation: () => ({
    data: { viewer: { session: { authenticated: true }, actor: { id: 'reader', about: { displayName: 'Reader' } } } },
  }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
// The author faces, with their Message verdict (ActorCan.message) when the host offers the action; no legacy request.
vi.mock('@/main/userMessaging/matrix/useActorProfiles', () => ({
  useActorProfiles: (...args: unknown[]) => {
    harness.profileArgs(...args);
    return harness.profiles;
  },
}));
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({}));
vi.mock('@/main/userMessaging/matrix/useNativeRoomTimeline', () => ({
  useNativeRoomTimeline: () => {
    const [events, setEvents] = useState(harness.events ?? seeded);
    return {
      messages: projectMessages(events, host).filter(message => !message.deleted),
      loading: false,
      unavailable: false,
      truncated: harness.truncated,
      loadMedia: harness.loadMedia,
      acceptSentEvent: (event: RawEvent) => setEvents(previous => [...previous, event]),
    };
  },
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('./useMentionableContributors', () => ({
  useMentionableContributors: () => ({ searchMentions: undefined }),
}));
vi.mock('@/crd/primitives/avatar');

const writer = [
  AuthorizationPrivilege.Read,
  AuthorizationPrivilege.CreateMessage,
  AuthorizationPrivilege.CreateMessageReply,
];
const sizeLimit = { 'm.upload.size': 5 * 1024 * 1024 };
const acknowledged = { event_id: '$new' };
const file = new File(['image'], 'image.png', { type: 'image/png' });
const media = { content_uri: `mxc://${host}/file-1` };
const topLevel = () => within(screen.getByTestId('top-level'));
const card = (text: string) => screen.getByText(text).closest('.group\\/comment') as HTMLElement;
const toggle = (text = 'First comment', label = 'comments.reply') =>
  fireEvent.click(within(card(text)).getByRole('button', { name: label }));
const replyBox = (id = '$root') => within(document.getElementById(`comment-reply-input-${id}`) as HTMLElement);
const typeText = (scope: ReturnType<typeof within>, text: string) =>
  fireEvent.change(scope.getByRole('textbox'), { target: { value: text } });
const pickImage = (scope: ReturnType<typeof within>) =>
  fireEvent.change(
    scope
      .getByRole('button', { name: 'comments.attachments.addImage' })
      .parentElement?.querySelector('input') as HTMLInputElement,
    {
      target: { files: [file] },
    }
  );
const clickSend = (scope: ReturnType<typeof within>) =>
  act(async () => fireEvent.click(scope.getByRole('button', { name: 'comments.send' })));
const relation = {
  'm.relates_to': {
    rel_type: 'm.thread',
    event_id: '$root',
    is_falling_back: false,
    'm.in_reply_to': { event_id: '$root' },
  },
};

function Harness({
  privileges = writer,
  onMessageContributor,
  onUnsavedTextChange,
  messagesCount,
}: {
  privileges?: AuthorizationPrivilege[];
  messagesCount?: number;
  onMessageContributor?: (contributor: { id: string }) => void;
  onUnsavedTextChange?: (hasUnsavedText: boolean) => void;
} = {}) {
  const { thread, commentInput, commentCount } = useCrdRoomComments({
    roomId,
    room: { authorization: { myPrivileges: privileges }, messagesCount },
    onMessageContributor,
    onUnsavedTextChange,
  });
  return (
    <>
      {thread}
      <div data-testid="top-level">{commentInput}</div>
      <output data-testid="count">{commentCount}</output>
    </>
  );
}

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});
beforeEach(() => {
  client.getMediaConfig.mockReset().mockResolvedValue(sizeLimit);
  client.sendEvent.mockReset().mockResolvedValue(acknowledged);
  client.redactEvent.mockReset().mockResolvedValue({ event_id: '$removal' });
  // The count the server gave at page load.
  cache.restore({ [`Room:${roomId}`]: { __typename: 'Room', id: roomId, messageCount: seeded.length } });
  client.http.authedRequest.mockReset().mockResolvedValue(media);
  notify.mockClear();
  harness.events = undefined;
  harness.truncated = false;
  harness.loadMedia = undefined;
  harness.profiles = new Map();
  harness.profileArgs.mockReset();
});

it('renders two acknowledged Matrix replies under their original comment', async () => {
  client.sendEvent.mockResolvedValueOnce({ event_id: '$reply-1' }).mockResolvedValueOnce({ event_id: '$reply-2' });
  const error = vi.spyOn(console, 'error');
  try {
    render(<Harness />);
    toggle();
    typeText(replyBox(), 'Reply one');
    await clickSend(replyBox());

    const root = screen.getByText('First comment').closest('li') as HTMLElement;
    expect(within(root).getByText('Reply one')).toBeVisible();
    const replyInThread = within(card('Reply one')).getByRole('button', { name: 'comments.replyInThread' });
    fireEvent.click(replyInThread);
    typeText(replyBox(), 'Reply two');
    await clickSend(replyBox());

    expect(within(root).getByText('Reply two')).toBeVisible();
    expect(screen.getAllByText('Reply one')).toHaveLength(1);
    expect(client.sendEvent.mock.calls).toEqual([
      [matrixRoomId, '$root', 'm.room.message', { msgtype: 'm.text', body: 'Reply one', ...relation }],
      [matrixRoomId, '$root', 'm.room.message', { msgtype: 'm.text', body: 'Reply two', ...relation }],
    ]);
    expect(error).not.toHaveBeenCalled();
  } finally {
    error.mockRestore();
  }
});

const guest = '91ea202f-a0de-46ab-b0c6-7b6f152f7b50';
const mentioned = {
  format: 'org.matrix.custom.html',
  formatted_body: `Hello <a href="https://matrix.to/#/@${guest}:${host}">Guest</a>`,
  'm.mentions': { user_ids: [`@${guest}:${host}`] },
};

it('sends a mention as the name in the body, a pill in the rich form and the actor in the mention set', async () => {
  render(<Harness />);
  typeText(topLevel(), `Hello [@Guest](${guest})`);
  await clickSend(topLevel());

  expect(client.sendEvent).toHaveBeenCalledExactlyOnceWith(matrixRoomId, null, 'm.room.message', {
    msgtype: 'm.text',
    body: 'Hello @Guest',
    ...mentioned,
  });
});

it('a reply with a mention keeps its relation', async () => {
  render(<Harness />);
  toggle();
  typeText(replyBox(), `Hello [@Guest](${guest})`);
  await clickSend(replyBox());

  expect(client.sendEvent).toHaveBeenCalledExactlyOnceWith(matrixRoomId, '$root', 'm.room.message', {
    msgtype: 'm.text',
    body: 'Hello @Guest',
    ...mentioned,
    ...relation,
  });
});

it('sends a comment with no mention without a rich form', async () => {
  render(<Harness />);
  typeText(topLevel(), 'Hello **all**');
  await clickSend(topLevel());

  expect(client.sendEvent).toHaveBeenCalledExactlyOnceWith(matrixRoomId, null, 'm.room.message', {
    msgtype: 'm.text',
    body: 'Hello **all**',
  });
});

it('an image caption with a mention carries the rich form and the mention set, as a text comment does', async () => {
  render(<Harness />);
  const box = topLevel();
  await box.findByRole('button', { name: 'comments.attachments.addImage' });
  typeText(box, `Hello [@Guest](${guest})`);
  pickImage(box);
  await clickSend(box);

  await waitFor(() =>
    expect(client.sendEvent).toHaveBeenCalledExactlyOnceWith(matrixRoomId, null, 'm.room.message', {
      msgtype: 'm.image',
      url: media.content_uri,
      filename: file.name,
      info: { mimetype: file.type },
      body: 'Hello @Guest',
      ...mentioned,
    })
  );
});

it('your own sent image caption shows its mention as a chip to the current name and profile', async () => {
  harness.profiles = new Map([[guest, { displayName: 'Guest Now', url: '/user/guest' }]]);
  render(<Harness />);
  const box = topLevel();
  await box.findByRole('button', { name: 'comments.attachments.addImage' });
  typeText(box, `Hello [@Guest](${guest})`);
  pickImage(box);
  await clickSend(box);

  expect(await screen.findByRole('link', { name: '@Guest Now' })).toHaveAttribute('href', '/user/guest');
});

it('shows a received image caption sent as html with its mention as a chip to the current name and profile', () => {
  harness.events = [
    {
      ...baseEvent('$image', 'Hello @Guest'),
      content: {
        msgtype: 'm.image',
        url: media.content_uri,
        filename: file.name,
        info: { mimetype: file.type },
        body: 'Hello @Guest',
        ...mentioned,
      },
    },
  ];
  harness.profiles = new Map([[guest, { displayName: 'Guest Now', url: '/user/guest' }]]);
  harness.loadMedia = () => new Promise(() => undefined);
  render(<Harness />);

  const chip = screen.getByRole('link', { name: '@Guest Now' });
  expect(chip).toHaveAttribute('href', '/user/guest');
  const comment = within(chip.closest('.group\\/comment') as HTMLElement);
  expect(comment.getByRole('list', { name: 'messageAttachments.listLabel' })).toBeInTheDocument();
});

it('shows a comment sent as html with its mention as a chip to the current name and profile', () => {
  harness.events = [
    {
      ...baseEvent('$html', '@Guest hello'),
      content: { msgtype: 'm.text', body: '@Guest hello', ...mentioned },
    },
  ];
  harness.profiles = new Map([[guest, { displayName: 'Guest Now', url: '/user/guest' }]]);
  render(<Harness />);

  expect(screen.getByRole('link', { name: '@Guest Now' })).toHaveAttribute('href', '/user/guest');
  expect(harness.profileArgs.mock.lastCall?.[0]).toContain(guest);
});

it('does not send a mention that is not a picked actor: it keeps the draft and asks to pick again', async () => {
  render(<Harness />);
  typeText(topLevel(), 'Hello [@Guest](/user/guest)');
  await clickSend(topLevel());

  expect(client.sendEvent).not.toHaveBeenCalled();
  expect(topLevel().getByRole('textbox')).toHaveValue('Hello [@Guest](/user/guest)');
  expect(topLevel().getByRole('alert')).toHaveTextContent('comments.mentionUnresolved');

  typeText(topLevel(), 'Hello Guest');
  expect(topLevel().queryByRole('alert')).not.toBeInTheDocument();
});

it('keeps the reply and shows a send error when Matrix refuses it, then clears it on retry', async () => {
  client.sendEvent.mockRejectedValueOnce(new Error('refused'));
  render(<Harness />);
  toggle();
  typeText(replyBox(), 'Retry this');
  await clickSend(replyBox());
  expect(replyBox().getByRole('textbox')).toHaveValue('Retry this');
  expect(replyBox().getByText('comments.attachments.sendUnconfirmed')).toBeVisible();
  await clickSend(replyBox());
  expect(screen.getByText('Retry this')).toBeVisible();
  expect(document.getElementById('comment-reply-input-$root')).toBeNull();
});

it('keeping a draft while the Matrix media limit loads does not switch the text field', async () => {
  const limit = Promise.withResolvers<typeof sizeLimit>();
  client.getMediaConfig.mockReturnValueOnce(limit.promise);
  render(<Harness />);
  const input = topLevel().getByRole('textbox');
  typeText(topLevel(), 'Typed early');
  expect(topLevel().queryByRole('button', { name: 'comments.attachments.addImage' })).not.toBeInTheDocument();
  await act(async () => limit.resolve(sizeLimit));
  expect(topLevel().getByRole('button', { name: 'comments.attachments.addImage' })).toBeVisible();
  expect(topLevel().getByRole('textbox')).toBe(input);
  expect(input).toHaveValue('Typed early');
});

it('sends a comment caption and its one image in one confirmed Matrix event', async () => {
  const send = Promise.withResolvers<typeof acknowledged>();
  client.sendEvent.mockReturnValueOnce(send.promise);
  render(<Harness />);
  const box = topLevel();
  await box.findByRole('button', { name: 'comments.attachments.addImage' });
  typeText(box, 'See this');
  pickImage(box);
  pickImage(box);
  expect(box.getAllByText(file.name)).toHaveLength(1);
  expect(box.getByText('comments.attachments.errorTooMany')).toBeVisible();
  await clickSend(box);
  expect(box.getByRole('textbox')).toHaveValue('See this');
  expect(box.getByRole('textbox')).toHaveAttribute('aria-disabled', 'true');
  expect(client.sendEvent).toHaveBeenCalledExactlyOnceWith(matrixRoomId, null, 'm.room.message', {
    msgtype: 'm.image',
    url: media.content_uri,
    filename: file.name,
    info: { mimetype: file.type },
    body: 'See this',
  });
  await act(async () => send.resolve(acknowledged));
  expect(box.getByRole('textbox')).toHaveValue('');
  expect(box.queryByText(file.name)).not.toBeInTheDocument();
});

it('shows your own sent image as a picture as soon as Matrix acknowledges it, before the next sync', async () => {
  harness.loadMedia = vi.fn().mockResolvedValue(new Blob(['image'], { type: file.type }));
  const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:sent-image');
  const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
  try {
    render(<Harness />);
    const box = topLevel();
    await box.findByRole('button', { name: 'comments.attachments.addImage' });
    typeText(box, 'See this');
    pickImage(box);
    await clickSend(box);

    // The thread still holds only the sender's own copy: no sync has run in this harness.
    const sent = within(card('See this'));
    expect(await sent.findByRole('img', { name: 'messageAttachments.imageAlt' })).toHaveAttribute(
      'src',
      'blob:sent-image'
    );
    expect(sent.queryByText(file.name)).not.toBeInTheDocument();
    expect(harness.loadMedia).toHaveBeenCalledWith('file-1', expect.any(AbortSignal), 'screen');
  } finally {
    createObjectURL.mockRestore();
    revokeObjectURL.mockRestore();
  }
});

it('isolates reply attachments, keeps the draft on failed upload, and sends a single threaded retry', async () => {
  client.http.authedRequest.mockRejectedValueOnce(new Error('upload failed'));
  const retry = Promise.withResolvers<typeof media>();
  client.http.authedRequest.mockReturnValueOnce(retry.promise);
  render(<Harness />);
  toggle();
  await replyBox().findByRole('button', { name: 'comments.attachments.addImage' });
  pickImage(replyBox());
  typeText(replyBox(), 'Image reply');
  expect(topLevel().queryByText(file.name)).not.toBeInTheDocument();
  await clickSend(replyBox());
  expect(client.sendEvent).not.toHaveBeenCalled();
  expect(replyBox().getByRole('textbox')).toHaveValue('Image reply');
  expect(replyBox().getByText('comments.attachments.uploadFailed')).toBeVisible();
  await clickSend(replyBox());
  toggle();
  expect(replyBox().getByRole('textbox')).toHaveAttribute('aria-disabled', 'true');
  await act(async () => retry.resolve(media));
  expect(client.sendEvent).toHaveBeenCalledExactlyOnceWith(matrixRoomId, '$root', 'm.room.message', {
    msgtype: 'm.image',
    url: media.content_uri,
    filename: file.name,
    info: { mimetype: file.type },
    body: 'Image reply',
    ...relation,
  });
  expect(document.getElementById('comment-reply-input-$root')).toBeNull();
});

it('clears text and attachments when a reply target changes or closes', async () => {
  render(<Harness />);
  toggle();
  await replyBox().findByRole('button', { name: 'comments.attachments.addImage' });
  pickImage(replyBox());
  typeText(replyBox(), 'Private draft');
  toggle('Other comment');
  expect(replyBox('$other').getByRole('textbox')).toHaveValue('');
  expect(replyBox('$other').queryByText(file.name)).not.toBeInTheDocument();
  toggle();
  expect(replyBox().getByRole('textbox')).toHaveValue('');
  expect(replyBox().queryByText(file.name)).not.toBeInTheDocument();
});

it('reads no Matrix upload policy for a viewer with no write verdict', () => {
  render(<Harness privileges={[AuthorizationPrivilege.Read]} />);
  expect(client.getMediaConfig).not.toHaveBeenCalled();
  expect(topLevel().getByText('comments.cantComment')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'comments.reply' })).not.toBeInTheDocument();
});

it('keeps the top-level composer with a create-message verdict alone', async () => {
  render(<Harness privileges={[AuthorizationPrivilege.Read, AuthorizationPrivilege.CreateMessage]} />);
  await waitFor(() => expect(topLevel().getByRole('textbox')).toBeEnabled());
  expect(screen.queryByRole('button', { name: 'comments.reply' })).not.toBeInTheDocument();
});

// Upstream #10570 hover cards on comment authors, on native comments: the author's kind comes from the actor directory.
const otherAuthor = '7a1e1e44-4b3c-4f63-9bd2-5d0c7a8a2f01';
const otherAuthorThread = (canMessage?: boolean) => {
  harness.events = [{ ...baseEvent('$c1', 'first comment'), sender: `@${otherAuthor}:${host}` }];
  harness.profiles = new Map([
    [otherAuthor, { displayName: 'Other', url: '/u/other', kind: ActorType.User, canMessage }],
  ]);
};

it('the Message button on a comment author hover card reaches onMessageContributor', async () => {
  otherAuthorThread(true);
  const onMessageContributor = vi.fn();
  render(<Harness onMessageContributor={onMessageContributor} />);
  await userEvent.hover(screen.getAllByRole('link', { name: 'Other' })[0]);
  await userEvent.click(await screen.findByRole('button', { name: 'contributors.card.message' }));
  expect(onMessageContributor).toHaveBeenCalledOnce();
  expect(onMessageContributor).toHaveBeenCalledWith(expect.objectContaining({ id: otherAuthor }));
});

it('an author who turned messaging off gets a card without the Message button', async () => {
  otherAuthorThread(false);
  render(<Harness onMessageContributor={vi.fn()} />);
  await userEvent.hover(screen.getAllByRole('link', { name: 'Other' })[0]);
  await screen.findByRole('link', { name: 'Other', hidden: false });
  await new Promise(resolve => setTimeout(resolve, 400));
  expect(document.querySelector('[data-slot="hover-card-content"]')).not.toBeNull();
  expect(screen.queryByRole('button', { name: 'contributors.card.message' })).not.toBeInTheDocument();
  expect(harness.profileArgs).toHaveBeenCalledWith(expect.anything(), true, true);
});

it('an author whose verdict is unanswered gets no Message button', async () => {
  otherAuthorThread();
  render(<Harness onMessageContributor={vi.fn()} />);
  await userEvent.hover(screen.getAllByRole('link', { name: 'Other' })[0]);
  await new Promise(resolve => setTimeout(resolve, 400));
  expect(screen.queryByRole('button', { name: 'contributors.card.message' })).not.toBeInTheDocument();
});

it('a host without the Message action never asks for the Message verdict', () => {
  otherAuthorThread(true);
  render(<Harness />);
  expect(harness.profileArgs).not.toHaveBeenCalledWith(expect.anything(), true, true);
  expect(harness.profileArgs).toHaveBeenCalledWith(expect.anything(), true, false);
});

it('shows your own reaction as soon as Matrix acknowledges it, before the next sync (PX-GAP-19)', async () => {
  harness.events = [
    ...seeded,
    {
      eventId: '$peer-reaction',
      type: 'm.reaction',
      sender: `@peer:${host}`,
      timestamp: 2,
      content: { 'm.relates_to': { rel_type: 'm.annotation', event_id: '$root', key: '👍' } },
    },
  ];
  client.sendEvent.mockResolvedValueOnce({ event_id: '$my-reaction' });
  render(<Harness privileges={[...writer, AuthorizationPrivilege.CreateMessageReaction]} />);

  await act(async () => fireEvent.click(within(card('First comment')).getByRole('button', { name: /👍\s*1/ })));

  expect(client.sendEvent).toHaveBeenCalledExactlyOnceWith(matrixRoomId, 'm.reaction', {
    'm.relates_to': { rel_type: 'm.annotation', event_id: '$root', key: '👍' },
  });
  await waitFor(() => expect(within(card('First comment')).getByRole('button', { name: /👍\s*2/ })).toBeTruthy());
});

const confirmDelete = async (text: string) => {
  fireEvent.click(within(card(text)).getByRole('button', { name: 'comments.delete' }));
  await act(async () =>
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'comments.delete' }))
  );
};

it('removes a deleted comment as soon as Matrix confirms the removal, before the next sync', async () => {
  render(<Harness />);
  await confirmDelete('First comment');

  expect(client.redactEvent).toHaveBeenCalledExactlyOnceWith(matrixRoomId, '$root');
  expect(screen.queryByText('First comment')).not.toBeInTheDocument();
  expect(screen.getByText('Other comment')).toBeVisible();
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

it('keeps the comment and reports the failure when Matrix refuses the removal', async () => {
  client.redactEvent.mockRejectedValueOnce(new Error('refused'));
  render(<Harness />);
  await confirmDelete('First comment');

  expect(screen.getByText('First comment')).toBeVisible();
  expect(notify).toHaveBeenCalledExactlyOnceWith('apollo.errors.network.generic', 'error');
});

it('updates the room count in the cache when a comment is added or removed', async () => {
  render(<Harness />);
  typeText(topLevel(), 'Third comment');
  await clickSend(topLevel());
  expect(screen.getByTestId('count')).toHaveTextContent('3');
  expect(cachedCount()).toBe(3);

  await confirmDelete('Third comment');
  await confirmDelete('First comment');
  expect(screen.getByTestId('count')).toHaveTextContent('1');
  expect(cachedCount()).toBe(1);
});

it('counts a removed comment that still has replies as removed', async () => {
  harness.events = [
    ...seeded,
    { ...baseEvent('$reply', 'A reply'), content: { msgtype: 'm.text', body: 'A reply', ...relation } },
  ];
  render(<Harness />);
  await confirmDelete('First comment');

  expect(screen.getByText('comments.deleted')).toBeVisible();
  expect(screen.getByText('A reply')).toBeVisible();
  expect(screen.getByTestId('count')).toHaveTextContent('2');
  expect(cachedCount()).toBe(2);
});

it('keeps the server total when the thread is too long to load whole', async () => {
  // Matrix history stops at a depth, so a busy thread loads only its newest comments.
  harness.truncated = true;
  cache.restore({ [`Room:${roomId}`]: { __typename: 'Room', id: roomId, messageCount: 1200 } });
  render(<Harness messagesCount={1200} />);
  expect(screen.getByTestId('count')).toHaveTextContent('1200');
  expect(cachedCount()).toBe(1200);

  await confirmDelete('First comment');
  expect(screen.queryByText('First comment')).not.toBeInTheDocument();
  expect(cachedCount()).toBe(1200);
});

const bo = '5d1f1a53-0f3f-4c0e-9d53-3d0cf2c1a7b2';
const pill = (id: string, name: string) => `<a href="https://matrix.to/#/@${id}:${host}">${name}</a>`;
const startEdit = (text: string) => fireEvent.click(within(card(text)).getByRole('button', { name: 'comments.edit' }));
const editBox = () => screen.getByRole('textbox', { name: 'comments.editing' });
const saveEdit = async (text?: string) => {
  if (text !== undefined) fireEvent.change(editBox(), { target: { value: text } });
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'comments.editSave' })));
};
const editOf = (eventId: string, body: string) => ({
  msgtype: 'm.text',
  body: `* ${body}`,
  'm.new_content': { msgtype: 'm.text', body },
  'm.relates_to': { rel_type: 'm.replace', event_id: eventId },
});
const replyEvent: RawEvent = {
  ...baseEvent('$reply', 'A reply'),
  timestamp: 2,
  content: { msgtype: 'm.text', body: 'A reply', ...relation },
};

it('an edited comment shows its new text at once and keeps its place, replies, reactions and the count', async () => {
  harness.events = [
    baseEvent('$root', 'First comment'),
    { ...baseEvent('$other', 'Other comment'), timestamp: 3 },
    replyEvent,
    {
      eventId: '$reaction',
      type: 'm.reaction',
      sender: `@peer:${host}`,
      timestamp: 4,
      content: { 'm.relates_to': { rel_type: 'm.annotation', event_id: '$root', key: '👍' } },
    },
  ];
  render(<Harness />);
  const order = () => [...document.querySelectorAll('.group\\/comment p')].map(({ textContent }) => textContent);
  expect(order()).toEqual(['Other comment', 'First comment', 'A reply']);
  startEdit('First comment');
  expect(editBox()).toHaveValue('First comment');
  await saveEdit('Corrected comment');

  expect(client.sendEvent).toHaveBeenCalledExactlyOnceWith(
    matrixRoomId,
    null,
    'm.room.message',
    editOf('$root', 'Corrected comment')
  );
  expect(screen.queryByRole('textbox', { name: 'comments.editing' })).not.toBeInTheDocument();
  expect(order()).toEqual(['Other comment', 'Corrected comment', 'A reply']);
  const edited = within(card('Corrected comment'));
  expect(edited.getByRole('button', { name: 'comments.editedAt' })).toBeVisible();
  expect(edited.getByText(/👍/)).toBeVisible();
  expect(within(card('Other comment')).queryByText('comments.edited')).not.toBeInTheDocument();
  expect(screen.getByTestId('count')).toHaveTextContent('3');
  expect(cachedCount()).toBe(3);
  expect(notify).not.toHaveBeenCalled();
});

it('an edited reply is sent without its thread relation and stays in its thread', async () => {
  harness.events = [...seeded, replyEvent];
  render(<Harness />);
  startEdit('A reply');
  await saveEdit('A better reply');

  expect(client.sendEvent).toHaveBeenCalledExactlyOnceWith(
    matrixRoomId,
    null,
    'm.room.message',
    editOf('$reply', 'A better reply')
  );
  const root = screen.getByText('First comment').closest('li') as HTMLElement;
  expect(within(root).getByText('A better reply')).toBeVisible();
});

it('an edit names everyone in the new content, and at the top level only the people it newly mentions', async () => {
  harness.events = [
    { ...baseEvent('$html', 'Hello @Guest'), content: { msgtype: 'm.text', body: 'Hello @Guest', ...mentioned } },
  ];
  render(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: 'comments.edit' }));
  expect(editBox()).toHaveValue(`Hello [@Guest](${guest})`);
  await saveEdit(`Hello [@Guest](${guest}) and [@Bo](${bo})`);

  expect(client.sendEvent.mock.lastCall?.[3]).toEqual({
    msgtype: 'm.text',
    body: '* Hello @Guest and @Bo',
    'm.new_content': {
      msgtype: 'm.text',
      body: 'Hello @Guest and @Bo',
      format: 'org.matrix.custom.html',
      formatted_body: `Hello ${pill(guest, 'Guest')} and ${pill(bo, 'Bo')}`,
      'm.mentions': { user_ids: [`@${guest}:${host}`, `@${bo}:${host}`] },
    },
    'm.mentions': { user_ids: [`@${bo}:${host}`] },
    'm.relates_to': { rel_type: 'm.replace', event_id: '$html' },
  });

  // Both are mentioned now, so the next edit has nobody new to tell.
  fireEvent.click(screen.getByRole('button', { name: 'comments.edit' }));
  await saveEdit(`Bye [@Guest](${guest}) and [@Bo](${bo})`);
  const second = client.sendEvent.mock.lastCall?.[3];
  expect(second['m.new_content']['m.mentions'].user_ids).toHaveLength(2);
  expect(second).not.toHaveProperty(['m.mentions']);
});

it('a mention sent as a link to a profile is a mention again in the editor', () => {
  harness.events = [
    {
      ...baseEvent('$old', 'Hi'),
      content: {
        msgtype: 'm.text',
        body: 'Hi [@Guest](https://alkem.io/user/guest)',
        'm.mentions': { user_ids: [`@${guest}:${host}`] },
      },
    },
  ];
  harness.profiles = new Map([[guest, { displayName: 'Guest', url: 'https://alkem.io/user/guest' }]]);
  render(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: 'comments.edit' }));
  expect(editBox()).toHaveValue(`Hi [@Guest](${guest})`);
});

it('a mention sent as a link is the person it links to, not another with the same name', () => {
  harness.events = [
    {
      ...baseEvent('$old', 'Hi'),
      content: {
        msgtype: 'm.text',
        body: 'Hi [@Sam](https://alkem.io/user/sam-2) and [@Sam](https://alkem.io/user/sam-1)',
        'm.mentions': { user_ids: [`@${guest}:${host}`, `@${bo}:${host}`] },
      },
    },
  ];
  harness.profiles = new Map([
    [guest, { displayName: 'Sam', url: 'https://alkem.io/user/sam-1' }],
    [bo, { displayName: 'Sam', url: 'https://alkem.io/user/sam-2' }],
  ]);
  render(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: 'comments.edit' }));
  expect(editBox()).toHaveValue(`Hi [@Sam](${bo}) and [@Sam](${guest})`);
});

it('offers Edit only on your own text comments, to an admin too', () => {
  harness.events = [
    ...seeded.slice(0, 1),
    { ...baseEvent('$peer', 'Peer comment'), sender: `@peer:${host}` },
    {
      ...baseEvent('$image', 'My image'),
      content: { msgtype: 'm.image', body: 'My image', filename: file.name, url: media.content_uri },
    },
    {
      ...baseEvent('$orphan', 'Reply to a removed one'),
      content: {
        ...replyEvent.content,
        body: 'Reply to a removed one',
        'm.relates_to': { rel_type: 'm.thread', event_id: '$gone' },
      },
    },
  ];
  render(<Harness privileges={[...writer, AuthorizationPrivilege.Delete]} />);
  const editIn = (text: string) => within(card(text)).queryByRole('button', { name: 'comments.edit' });

  expect(editIn('First comment')).toBeVisible();
  expect(editIn('Reply to a removed one')).toBeVisible();
  expect(within(card('Peer comment')).getByRole('button', { name: 'comments.delete' })).toBeVisible();
  expect(editIn('Peer comment')).not.toBeInTheDocument();
  expect(editIn('My image')).not.toBeInTheDocument();
  expect(editIn('comments.deleted')).not.toBeInTheDocument();
});

it('does not offer Edit when the viewer may neither comment nor reply', () => {
  const { rerender } = render(<Harness privileges={[AuthorizationPrivilege.Read]} />);
  expect(screen.queryByRole('button', { name: 'comments.edit' })).not.toBeInTheDocument();
  rerender(<Harness privileges={[AuthorizationPrivilege.Read, AuthorizationPrivilege.CreateMessageReply]} />);
  expect(screen.getAllByRole('button', { name: 'comments.edit' })).toHaveLength(2);
});

it('an edit that changes nothing closes the editor and sends nothing', async () => {
  render(<Harness />);
  startEdit('First comment');
  await saveEdit('First comment ');
  expect(client.sendEvent).not.toHaveBeenCalled();
  expect(screen.queryByRole('textbox', { name: 'comments.editing' })).not.toBeInTheDocument();
  expect(screen.getByText('First comment')).toBeVisible();
});

it('an edit leaves the comment and reply drafts alone', async () => {
  render(<Harness />);
  typeText(topLevel(), 'Unsent comment');
  toggle('Other comment');
  typeText(replyBox('$other'), 'Unsent reply');
  startEdit('First comment');
  await saveEdit('Corrected comment');
  expect(topLevel().getByRole('textbox')).toHaveValue('Unsent comment');
  expect(replyBox('$other').getByRole('textbox')).toHaveValue('Unsent reply');
});

it('an edit with a mention that is not a picked actor is not sent, and the editor asks to pick again', async () => {
  render(<Harness />);
  startEdit('First comment');
  await saveEdit('Hello [@Guest](/user/guest)');
  expect(client.sendEvent).not.toHaveBeenCalled();
  expect(editBox()).toHaveValue('Hello [@Guest](/user/guest)');
  expect(screen.getAllByRole('alert')).toHaveLength(1);
  expect(screen.getByRole('alert')).toHaveTextContent('comments.mentionUnresolved');
  fireEvent.change(editBox(), { target: { value: 'Hello Guest' } });
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it.each([
  ['a refusal', { errcode: 'M_FORBIDDEN' }, 'comments.editRefused'],
  ['any other failure', new Error('M_FORBIDDEN'), 'apollo.errors.network.generic'],
])('after commenting closed, %s keeps the editor and its text and says so once', async (_name, error, message) => {
  client.sendEvent.mockRejectedValueOnce(error);
  const { rerender } = render(<Harness />);
  startEdit('First comment');
  rerender(<Harness privileges={[AuthorizationPrivilege.Read]} />);
  await saveEdit('Corrected comment');

  expect(client.sendEvent).toHaveBeenCalledOnce();
  expect(notify).toHaveBeenCalledExactlyOnceWith(message, 'error');
  expect(editBox()).toHaveValue('Corrected comment');
  fireEvent.click(screen.getByRole('button', { name: 'comments.editCancel' }));
  expect(screen.getByText('First comment')).toBeVisible();
  expect(screen.queryByText('comments.edited')).not.toBeInTheDocument();
});

it('reports typed text in the comment box until it is cleared or sent', async () => {
  const unsaved = vi.fn();
  render(<Harness onUnsavedTextChange={unsaved} />);
  expect(unsaved).toHaveBeenLastCalledWith(false);
  typeText(topLevel(), '   ');
  expect(unsaved).toHaveBeenLastCalledWith(false);
  typeText(topLevel(), 'Half a thought');
  expect(unsaved).toHaveBeenLastCalledWith(true);
  await clickSend(topLevel());
  expect(unsaved).toHaveBeenLastCalledWith(false);
});

it('reports typed text in a reply until its box closes', () => {
  const unsaved = vi.fn();
  render(<Harness onUnsavedTextChange={unsaved} />);
  toggle();
  expect(unsaved).toHaveBeenLastCalledWith(false);
  typeText(replyBox(), 'Half a reply');
  expect(unsaved).toHaveBeenLastCalledWith(true);
  toggle();
  expect(unsaved).toHaveBeenLastCalledWith(false);
});

it('reports an open edit only while its text differs from what it started with', () => {
  const unsaved = vi.fn();
  render(<Harness onUnsavedTextChange={unsaved} />);
  startEdit('First comment');
  expect(unsaved).toHaveBeenLastCalledWith(false);
  fireEvent.change(editBox(), { target: { value: 'First comment, better' } });
  expect(unsaved).toHaveBeenLastCalledWith(true);
  fireEvent.change(editBox(), { target: { value: 'First comment' } });
  expect(unsaved).toHaveBeenLastCalledWith(false);
  fireEvent.change(editBox(), { target: { value: '' } });
  expect(unsaved).toHaveBeenLastCalledWith(true);
  fireEvent.click(screen.getByRole('button', { name: 'comments.editCancel' }));
  expect(unsaved).toHaveBeenLastCalledWith(false);
});

it('stops reporting a reply whose comment is deleted, since its box is gone', async () => {
  const unsaved = vi.fn();
  render(<Harness onUnsavedTextChange={unsaved} />);
  toggle();
  typeText(replyBox(), 'Half a reply');
  expect(unsaved).toHaveBeenLastCalledWith(true);
  toggle('First comment', 'comments.delete');
  await act(async () =>
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'comments.delete' }))
  );
  expect(document.getElementById('comment-reply-input-$root')).toBeNull();
  expect(unsaved).toHaveBeenLastCalledWith(false);
});
