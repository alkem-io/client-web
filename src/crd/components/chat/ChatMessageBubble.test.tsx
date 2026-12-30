import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { OverlayLayerContext } from '@/crd/lib/overlayLayer';
import type { ChatMessage } from './types';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { names?: string }) => (opts?.names ? `${key} ${opts.names}` : key),
  }),
}));

// Shared jsdom-safe avatar double from src/crd/primitives/__mocks__/avatar.tsx.
vi.mock('@/crd/primitives/avatar');

// The real picker is a lazy-loaded emoji grid; this double exposes one pick per emoji.
vi.mock('@/crd/components/common/EmojiPicker', () => ({
  EmojiPicker: ({ onSelect, trigger }: { onSelect: (emoji: string) => void; trigger: ReactNode }) => (
    <>
      {trigger}
      <button type="button" onClick={() => onSelect('👍')}>
        pick 👍
      </button>
    </>
  ),
}));

const { ChatMessageBubble } = await import('./ChatMessageBubble');

const baseMessage: ChatMessage = {
  id: 'm1',
  author: { id: 'u1', name: 'Alice Smith', avatarUrl: 'https://example.com/alice.png' },
  content: 'hello',
  timestampMs: 1000,
  reactions: [],
  isOwn: false,
};

describe('ChatMessageBubble', () => {
  test('no-gutter render (own message): no gutter wrapper, structure unchanged', () => {
    const { container } = render(<ChatMessageBubble message={{ ...baseMessage, isOwn: true }} />);
    // No w-8 gutter/spacer column and no sr-only attribution.
    expect(container.querySelector('.w-8')).not.toBeInTheDocument();
    expect(container.querySelector('.sr-only')).not.toBeInTheDocument();
    // Inside the swipe wrapper (two plain divs) sits the bubble column itself (items-end for own messages).
    expect(container.firstElementChild?.firstElementChild?.firstElementChild).toHaveClass('items-end');
  });

  test('no-gutter render (incoming, non-group): no gutter wrapper, structure unchanged', () => {
    const { container } = render(<ChatMessageBubble message={baseMessage} showAuthor={false} />);
    expect(container.querySelector('.w-8')).not.toBeInTheDocument();
    expect(container.firstElementChild?.firstElementChild?.firstElementChild).toHaveClass('items-start');
  });

  test('avatarGutter + showAvatar renders the size-8 avatar with empty alt and aria-hidden', () => {
    const { container } = render(
      <ChatMessageBubble message={baseMessage} avatarGutter={true} showAvatar={true} showAuthor={true} />
    );
    const avatar = container.querySelector('.size-8[aria-hidden="true"]');
    expect(avatar).toBeInTheDocument();
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('src', 'https://example.com/alice.png');
    expect(img).toHaveAttribute('alt', '');
  });

  test('a mention reads as @name, linked to the profile', () => {
    const { getByRole } = render(
      <ChatMessageBubble message={{ ...baseMessage, content: 'hi [@Ann Lee](https://alkem.io/user/ann)' }} />
    );
    expect(getByRole('link', { name: '@Ann Lee' })).toHaveAttribute('href', 'https://alkem.io/user/ann');
  });

  describe('a message in the html form', () => {
    const ann = '@0b6f2c1e-5d0e-4c58-9d55-0d5f6f1f6a11:alkem.io';
    const html = {
      content: '@Ann then **hi**',
      formattedBody: `<a href="https://matrix.to/#/${ann}">Ann then</a> <strong>hi</strong><img src="https://x.test/p.png">`,
      mentions: { [ann]: { name: 'Ann Now', href: 'https://alkem.io/user/ann' } },
    };

    test('shows the html, with the mention as a chip to the current name and profile', () => {
      const { getByRole, container } = render(<ChatMessageBubble message={{ ...baseMessage, ...html }} />);

      const chip = getByRole('link', { name: '@Ann Now' });
      expect(chip).toHaveAttribute('href', 'https://alkem.io/user/ann');
      expect(chip).toHaveAttribute('target', '_blank');
      expect(container.querySelector('strong')).toHaveTextContent('hi');
      expect(container.querySelector('img')).toBeNull();
      expect(container).not.toHaveTextContent('**');
    });

    test('quoted in a reply, it reads as text with the current name and holds no link', () => {
      const { getByRole } = render(
        <ChatMessageBubble
          message={{ ...baseMessage, replyTo: { id: 'p1', authorName: 'Bob Jones', excerpt: html.content, ...html } }}
        />
      );

      const quote = getByRole('button', { name: /Bob Jones/ });
      expect(quote).toHaveTextContent('@Ann Now hi');
      expect(quote.querySelector('a')).toBeNull();
    });

    test('quoted in a reply, its lines stay apart', () => {
      const { getByRole } = render(
        <ChatMessageBubble
          message={{
            ...baseMessage,
            replyTo: { id: 'p1', authorName: 'Bob Jones', excerpt: 'first\nsecond', formattedBody: 'first<br>second' },
          }}
        />
      );

      expect(getByRole('button', { name: /Bob Jones/ })).toHaveTextContent('Bob Jonesfirst second');
    });
  });

  test('the group sender avatar shows the availability dot and opens the sender card', async () => {
    const { getByRole, findByText } = render(
      <ChatMessageBubble
        message={{
          ...baseMessage,
          author: { id: 'u1', name: 'Alice Smith', statusMessage: 'In a workshop', presence: 'online' },
        }}
        avatarGutter={true}
        showAvatar={true}
        showAuthor={true}
      />
    );
    fireEvent.click(getByRole('button', { name: 'Alice Smith, In a workshop presence.online' }));
    expect(await findByText('In a workshop')).toBeInTheDocument();
  });

  test('avatarGutter without showAvatar renders the spacer and no avatar', () => {
    const { container } = render(
      <ChatMessageBubble message={baseMessage} avatarGutter={true} showAvatar={false} showAuthor={false} />
    );
    expect(container.querySelector('img')).not.toBeInTheDocument();
    expect(container.querySelector('.size-8')).not.toBeInTheDocument();
    // The w-8 spacer column is still present to hold the indent.
    expect(container.querySelector('.w-8')).toBeInTheDocument();
  });

  test('continuation (gutter present, showAuthor false) renders the sr-only sender name', () => {
    const { getByText } = render(
      <ChatMessageBubble message={baseMessage} avatarGutter={true} showAvatar={false} showAuthor={false} />
    );
    const srName = getByText('Alice Smith');
    expect(srName).toHaveClass('sr-only');
  });

  test('first-of-run (showAuthor) renders the visible name row + VC badge when applicable', () => {
    const vcMessage: ChatMessage = {
      ...baseMessage,
      author: { id: 'u1', name: 'Alice Smith', avatarUrl: 'https://example.com/alice.png', isVirtualContributor: true },
    };
    const { getByText, container } = render(
      <ChatMessageBubble message={vcMessage} avatarGutter={true} showAvatar={true} showAuthor={true} />
    );
    // The avatar button names the sender too, in screen-reader-only text.
    const nameSpan = getByText('Alice Smith', { selector: ':not(.sr-only)' });
    expect(nameSpan).toBeInTheDocument();
    // VC badge renders (VirtualContributorBadge renders "virtualContributor" key via the mocked t()).
    expect(container.textContent).toContain('virtualContributor');
  });

  describe('text bubble visibility', () => {
    const attachment = {
      id: 'att-1',
      url: 'https://alkem.io/storage/document/doc-1',
      displayName: 'photo.png',
      mimeType: 'image/png',
      size: 1024,
    };
    // The text bubble is the only `rounded-2xl` element in the tree.
    const bubbleOf = (container: HTMLElement) => container.querySelector('.rounded-2xl');

    test('a message with text renders the bubble', () => {
      const { container } = render(<ChatMessageBubble message={baseMessage} />);
      expect(bubbleOf(container)).toBeInTheDocument();
    });

    test('an attachment-only message renders its attachments and no empty bubble', () => {
      const { container } = render(
        <ChatMessageBubble message={{ ...baseMessage, content: '', attachments: [attachment] }} />
      );
      expect(bubbleOf(container)).not.toBeInTheDocument();
      expect(container.querySelector('img[alt]')).toBeInTheDocument();
    });

    // Regression guard: the old condition was `hasText || !hasAttachments`, so a
    // message with NEITHER text nor attachments still painted an empty bubble
    // wrapping an empty MarkdownContent.
    test('a message with neither text nor attachments renders no bubble at all', () => {
      const { container } = render(<ChatMessageBubble message={{ ...baseMessage, content: '   ' }} />);
      expect(bubbleOf(container)).not.toBeInTheDocument();
    });

    // A caption-less media event carries the filename as its body (MSC2530), so the
    // text would otherwise render as a line above its own attachment.
    test('text equal to the single attachment displayName renders the attachment but no text line', () => {
      const { container } = render(
        <ChatMessageBubble message={{ ...baseMessage, content: 'photo.png', attachments: [attachment] }} />
      );
      expect(bubbleOf(container)).not.toBeInTheDocument();
      expect(container.querySelector('img[alt]')).toBeInTheDocument();
      // A genuine caption still renders.
      const withCaption = render(
        <ChatMessageBubble message={{ ...baseMessage, content: 'look at this', attachments: [attachment] }} />
      );
      expect(bubbleOf(withCaption.container)).toBeInTheDocument();
    });

    // Element Web's voice message has no filename: its body is the display name.
    test('hides the Voice message body above a voice attachment', () => {
      const voice = {
        id: 'att-voice',
        url: 'https://alkem.io/storage/document/voice-1',
        displayName: 'Voice message',
        mimeType: 'audio/ogg',
        voice: { durationMs: 7300, waveform: [0, 512, 1024] },
      };
      const { container } = render(
        <ChatMessageBubble message={{ ...baseMessage, content: 'Voice message', attachments: [voice] }} />
      );
      expect(container).not.toHaveTextContent('Voice message');
      expect(container.querySelector('audio')).toBeInTheDocument();
    });

    test('a caption sits below its media, and the quoted message above both', () => {
      const { getByRole, getByText } = render(
        <ChatMessageBubble
          message={{
            ...baseMessage,
            content: 'look at **this**',
            attachments: [attachment],
            replyTo: { id: 'm0', excerpt: 'the parent' },
          }}
        />
      );
      const order = [
        getByText('the parent'),
        getByRole('img', { name: 'messageAttachments.imageAlt' }),
        getByText('this', { selector: 'strong' }),
      ];
      expect(order[0].compareDocumentPosition(order[1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(order[1].compareDocumentPosition(order[2]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
  });

  describe('the two controls', () => {
    const photo = { displayName: 'photo.png', mimeType: 'image/png', url: 'https://example.test/photo.png' };
    const file = { displayName: 'notes.pdf', mimeType: 'application/pdf', url: 'https://example.test/notes.pdf' };
    const isControl = (element: Element) => /^(reply\.action|thread\.)/.test(element.getAttribute('aria-label') ?? '');
    const renderActionable = (
      message: Partial<ChatMessage>,
      props: Partial<ComponentProps<typeof ChatMessageBubble>> = {}
    ) =>
      render(
        <ChatMessageBubble
          message={{ ...baseMessage, ...message }}
          canReact={true}
          onAddReaction={vi.fn()}
          onReply={vi.fn()}
          onEdit={message.isOwn ? vi.fn() : undefined}
          onDelete={message.isOwn ? vi.fn() : undefined}
          {...props}
        />
      );
    const menuItems = () => {
      fireEvent.click(screen.getByRole('button', { name: 'thread.messageOptions' }));
      return screen.getAllByRole('menuitem').map(item => item.textContent);
    };

    describe.each([
      ['text', { content: 'hello' }],
      ['an image', { content: '', attachments: [photo] }],
      ['a file', { content: '', attachments: [file] }],
      ['text with an image', { content: 'look at this', attachments: [photo] }],
      ['an image with reactions', { attachments: [photo], reactions: [{ emoji: '👍', count: 1, hasReacted: false }] }],
    ])('of %s', (_name, message: Partial<ChatMessage>) => {
      test.each([
        [true, ['thread.messageOptions', 'thread.addReaction']],
        [false, ['reply.action', 'thread.addReaction']],
      ])('sit beside the content, the reaction outermost (own: %s)', (isOwn, names) => {
        const { container } = renderActionable({ ...message, isOwn });
        const controls = [...container.querySelectorAll('button')].filter(isControl);
        expect(controls.map(control => control.getAttribute('aria-label'))).toEqual(names);

        const content = controls[0].previousElementSibling as HTMLElement;
        expect(controls[1].parentElement).toBe(content.parentElement);
        expect(content.parentElement).toHaveClass('items-center');
        expect(content.parentElement?.classList.contains('flex-row-reverse')).toBe(isOwn);
        if (message.content) expect(within(content).getByText(message.content)).toBeInTheDocument();
        if (message.attachments) expect(within(content).getByRole('list')).toBeInTheDocument();
      });
    });

    test('a quote shown without text stays with the content', () => {
      renderActionable({
        isOwn: true,
        content: '',
        attachments: [photo],
        replyTo: { id: 'p1', excerpt: 'the parent' },
      });
      const content = screen.getByRole('button', { name: 'thread.messageOptions' }).previousElementSibling;
      expect(content).toContainElement(screen.getByText('the parent'));
    });

    test('the menu lists Reply, Edit and Delete, in that order', () => {
      renderActionable({ isOwn: true });
      expect(menuItems()).toEqual(['reply.action', 'edit.action', 'delete.action']);
    });

    test.each([
      ['Edit', { onEdit: undefined }, ['reply.action', 'delete.action']],
      ['Reply', { onReply: undefined }, ['edit.action', 'delete.action']],
      ['Delete', { onDelete: undefined }, ['reply.action', 'edit.action']],
    ])('the menu leaves out %s when it is not offered', (_name, props, items) => {
      renderActionable({ isOwn: true }, props);
      expect(menuItems()).toEqual(items);
    });

    test.each([
      ['nothing is offered', {}, { onReply: undefined, onEdit: undefined, onDelete: undefined }],
      ['the message is deleted', { deleted: true }, {}],
    ])('there is no menu when %s', (_name, message, props) => {
      renderActionable({ isOwn: true, ...message }, props);
      expect(screen.queryByRole('button', { name: 'thread.messageOptions' })).not.toBeInTheDocument();
    });

    test('the menu button stays visible while its menu is open', () => {
      renderActionable({ isOwn: true });
      menuItems();
      const button = screen.getByRole('button', { name: 'thread.messageOptions' });
      expect(button).toHaveAttribute('data-state', 'open');
      expect(button).toHaveClass('data-[state=open]:flex', 'data-[state=open]:opacity-100');
    });

    test('the menu takes the layer of the window the chat is in', () => {
      render(
        <OverlayLayerContext value="z-[90]">
          <ChatMessageBubble message={{ ...baseMessage, isOwn: true }} onReply={vi.fn()} />
        </OverlayLayerContext>
      );
      menuItems();
      expect(screen.getByRole('menu')).toHaveClass('z-[90]');
    });
  });

  test('reactions render inside the gutter-offset column', () => {
    const messageWithExtras: ChatMessage = {
      ...baseMessage,
      reactions: [{ emoji: '👍', count: 1, hasReacted: false }],
    };
    const { container } = render(
      <ChatMessageBubble message={messageWithExtras} avatarGutter={true} showAvatar={true} showAuthor={true} />
    );
    const gutter = container.querySelector('.w-8');
    expect(gutter?.nextElementSibling?.textContent).toContain('👍');
  });

  // jsdom has no layout, so these pin the classes the browser check relies on:
  // a long unbroken token must be allowed to break, and the cap that leaves room
  // for two actions must be taken of the thread width rather than of a shrink-to-fit box.
  describe('text wrapping', () => {
    const bubbleOf = (container: HTMLElement) => container.querySelector('.rounded-2xl') as HTMLElement;

    test('the bubble lets an unbroken token wrap anywhere and may shrink below it', () => {
      const { container } = render(<ChatMessageBubble message={{ ...baseMessage, content: 'x'.repeat(300) }} />);
      expect(bubbleOf(container)).toHaveClass('[overflow-wrap:anywhere]', 'max-w-full');
    });

    test.each([false, true])('the message row spans the column so the cap is taken of the thread (own: %s)', isOwn => {
      const { container } = render(<ChatMessageBubble message={{ ...baseMessage, isOwn }} />);
      const content = bubbleOf(container).parentElement;
      expect(content).toHaveClass('min-w-0', 'max-w-[calc(100%-4rem)]');
      expect(content?.parentElement).toHaveClass('w-full');
    });

    test('in a group the bubble column fills the space beside the avatar gutter', () => {
      const { container } = render(<ChatMessageBubble message={baseMessage} avatarGutter={true} showAvatar={true} />);
      expect(container.querySelector('.w-8')?.nextElementSibling).toHaveClass('min-w-0', 'flex-1');
    });
  });

  describe('text is shown as typed', () => {
    test.each([
      ['an angle-bracketed word', 'see <this> here', 'see <this> here'],
      ['a message that is only a tag-like token', '<hello>', '<hello>'],
      ['an HTML-looking tag pair', '<b>bold</b>', '<b>bold</b>'],
    ])('%s stays visible as literal text', (_label, content, expected) => {
      const { container } = render(<ChatMessageBubble message={{ ...baseMessage, content }} />);
      expect(container.querySelector('.rounded-2xl')?.textContent).toBe(expected);
      expect(container.querySelector('.rounded-2xl b')).not.toBeInTheDocument();
    });

    test('markdown formatting still renders', () => {
      const { container } = render(<ChatMessageBubble message={{ ...baseMessage, content: 'a **b** c' }} />);
      expect(container.querySelector('.rounded-2xl strong')?.textContent).toBe('b');
    });

    test('a line that starts with a tag does not swallow the markdown on the lines after it', () => {
      const content = '<note>\n**Important**: read this\n- item one\n- item two';
      const { container } = render(<ChatMessageBubble message={{ ...baseMessage, content }} />);
      const bubble = container.querySelector('.rounded-2xl');
      expect(bubble?.textContent).toContain('<note>');
      expect(bubble?.querySelector('strong')?.textContent).toBe('Important');
      expect(bubble?.querySelectorAll('li')).toHaveLength(2);
    });

    test('a single line break, as typed with Shift+Enter, stays a line break', () => {
      const { container } = render(
        <ChatMessageBubble message={{ ...baseMessage, content: 'first line\nsecond line' }} />
      );
      const paragraph = container.querySelector('.rounded-2xl p');
      expect(paragraph?.textContent).toBe('first line\nsecond line');
      expect(paragraph?.closest('.\\[\\&_p\\]\\:whitespace-pre-line')).not.toBeNull();
    });

    test('an autolinked URL still renders as a link', () => {
      const { container } = render(
        <ChatMessageBubble message={{ ...baseMessage, content: '<https://alkem.io/path>' }} />
      );
      expect(container.querySelector('.rounded-2xl a')).toHaveAttribute('href', 'https://alkem.io/path');
    });
  });

  describe('picking an emoji', () => {
    const renderPickable = (reactions: ChatMessage['reactions']) => {
      const onAddReaction = vi.fn();
      const onRemoveReaction = vi.fn();
      const utils = render(
        <ChatMessageBubble
          message={{ ...baseMessage, reactions }}
          canReact={true}
          onAddReaction={onAddReaction}
          onRemoveReaction={onRemoveReaction}
        />
      );
      fireEvent.click(utils.getByRole('button', { name: 'pick 👍' }));
      return { onAddReaction, onRemoveReaction };
    };

    test('adds a reaction the user has not made yet', () => {
      const { onAddReaction, onRemoveReaction } = renderPickable([{ emoji: '👍', count: 2, hasReacted: false }]);
      expect(onAddReaction).toHaveBeenCalledWith('👍');
      expect(onRemoveReaction).not.toHaveBeenCalled();
    });

    test('removes the reaction when the user already reacted with that emoji, like its pill does', () => {
      const { onAddReaction, onRemoveReaction } = renderPickable([{ emoji: '👍', count: 1, hasReacted: true }]);
      expect(onAddReaction).not.toHaveBeenCalled();
      expect(onRemoveReaction).toHaveBeenCalledWith('👍');
    });

    test('adds when the only matching reaction is a different key', () => {
      const { onAddReaction } = renderPickable([{ emoji: '👍🏽', count: 1, hasReacted: true }]);
      expect(onAddReaction).toHaveBeenCalledWith('👍');
    });
  });

  describe('add-reaction trigger on touch screens', () => {
    const triggerOf = (revealed?: boolean) =>
      render(
        <ChatMessageBubble message={baseMessage} canReact={true} onAddReaction={vi.fn()} revealed={revealed} />
      ).getByRole('button', { name: 'thread.addReaction' });

    test('without hover it stays out of the way until the message is tapped', () => {
      const trigger = triggerOf(false);
      expect(trigger).toHaveClass('[@media(hover:none)]:hidden');
    });

    test('a tapped (revealed) message shows the trigger', () => {
      const trigger = triggerOf(true);
      expect(trigger).toHaveClass('opacity-100');
      expect(trigger).not.toHaveClass('[@media(hover:none)]:hidden');
      expect(trigger).not.toHaveClass('opacity-0');
    });

    test('with hover it still appears on hover and on keyboard focus', () => {
      const trigger = triggerOf(false);
      expect(trigger).toHaveClass('opacity-0', 'group-hover:opacity-100', 'focus-visible:opacity-100');
    });
  });

  describe('group position corners', () => {
    const cornersOf = (groupPosition: 'single' | 'first' | 'middle' | 'last', isOwn = false) =>
      render(<ChatMessageBubble message={{ ...baseMessage, isOwn }} groupPosition={groupPosition} />)
        .container.querySelector('.rounded-2xl')
        ?.getAttribute('class');

    test.each([
      ['single', ['rounded-bl-sm'], ['rounded-tl-sm']],
      ['first', ['rounded-bl-sm'], ['rounded-tl-sm']],
      ['middle', ['rounded-tl-sm', 'rounded-bl-sm'], []],
      ['last', ['rounded-tl-sm'], ['rounded-bl-sm']],
    ] as const)('incoming %s', (position, present, absent) => {
      const classes = cornersOf(position)?.split(' ') ?? [];
      for (const c of present) expect(classes).toContain(c);
      for (const c of absent) expect(classes).not.toContain(c);
    });

    test.each([
      ['middle', ['rounded-tr-sm', 'rounded-br-sm']],
      ['last', ['rounded-tr-sm']],
    ] as const)('own %s mirrors to the right', (position, present) => {
      const classes = cornersOf(position, true)?.split(' ') ?? [];
      for (const c of present) expect(classes).toContain(c);
    });
  });
});

describe('ChatMessageBubble links', () => {
  const linkIn = (content: string) => {
    const { container } = render(<ChatMessageBubble message={{ ...baseMessage, content }} />);
    return container.querySelector('a');
  };

  // Chat lives in a popup over whatever page the user is on, so following any web
  // link in place would lose that page, even when the link stays on the platform.
  test.each([
    ['external', '[x](https://example.com/a)'],
    ['bare external URL', 'https://example.com/a'],
    ['same-origin', `[x](${window.location.origin}/space/a)`],
    ['relative', '[x](/space/a)'],
    ['protocol-relative', '[x](//example.com/a)'],
  ])('%s link opens in a new tab', (_name, content) => {
    const link = linkIn(content);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  test('a host can limit new tabs to external links', () => {
    const { container } = render(
      <ChatMessageBubble
        newTabLinks="external"
        message={{ ...baseMessage, content: `[a](${window.location.origin}/space/a) [b](https://example.com/b)` }}
      />
    );
    const [internal, external] = container.querySelectorAll('a');
    expect(internal).not.toHaveAttribute('target');
    expect(external).toHaveAttribute('target', '_blank');
  });

  test.each([
    ['fragment', '[x](#section)'],
    ['mailto', '[x](mailto:a@example.com)'],
    ['unparseable', '[x](http://)'],
  ])('%s link stays as it is', (_name, content) => {
    const link = linkIn(content);
    expect(link).toHaveAttribute('href');
    expect(link).not.toHaveAttribute('target');
    expect(link).not.toHaveAttribute('rel');
  });

  test('a remote markdown image renders as a link, never an <img> the reader fetches', () => {
    const src = 'https://attacker.example/p.png';
    const { container } = render(<ChatMessageBubble message={{ ...baseMessage, content: `![pixel](${src})` }} />);
    expect(container.querySelector(`img[src="${src}"]`)).not.toBeInTheDocument();
    const link = container.querySelector(`a[href="${src}"]`);
    expect(link).toHaveTextContent('pixel');
  });
});

describe('ChatMessageBubble — replies', () => {
  test('a reply quotes the author and an excerpt of its parent; clicking the quote jumps to it', () => {
    const onJumpToMessage = vi.fn();
    const { getByRole } = render(
      <ChatMessageBubble
        message={{ ...baseMessage, replyTo: { id: 'p1', authorName: 'Bob Jones', excerpt: 'the original' } }}
        onJumpToMessage={onJumpToMessage}
      />
    );
    const quote = getByRole('button', { name: /reply\.inReplyTo.*Bob Jones.*the original/ });
    fireEvent.click(quote);
    expect(onJumpToMessage).toHaveBeenCalledWith('p1');
  });

  test('a quoted voice message is named as one, not by its file name', () => {
    const { container } = render(
      <ChatMessageBubble
        message={{ ...baseMessage, replyTo: { id: 'p1', excerpt: 'Voice message.ogg', isVoice: true } }}
      />
    );
    expect(container).toHaveTextContent('voice.message');
    expect(container).not.toHaveTextContent('Voice message.ogg');
  });

  test('the excerpt is rendered as markdown, never as its source, and its links are not links', () => {
    const { getByRole } = render(
      <ChatMessageBubble
        message={{ ...baseMessage, replyTo: { id: 'p1', excerpt: '**important** see [the doc](https://example.org)' } }}
      />
    );
    const quote = getByRole('button', { name: /reply\.inReplyTo/ });
    expect(quote).toHaveTextContent('important see the doc');
    expect(quote.querySelector('strong')).toHaveTextContent('important');
    expect(quote.querySelector('a')).not.toBeInTheDocument();
  });

  test('a parent that is not loaded or was removed is said to be unavailable, with nothing to click', () => {
    const { getByText, queryByRole } = render(
      <ChatMessageBubble message={{ ...baseMessage, replyTo: { id: 'p1', isMissing: true } }} />
    );
    expect(getByText('reply.missing')).toBeInTheDocument();
    expect(queryByRole('button', { name: /reply\.inReplyTo/ })).not.toBeInTheDocument();
  });

  test('a parent that is still being looked up is said to be loading, not unavailable', () => {
    const { getByText, queryByText, queryByRole } = render(
      <ChatMessageBubble message={{ ...baseMessage, replyTo: { id: 'p1', isLoading: true } }} />
    );
    expect(getByText('reply.loading')).toBeInTheDocument();
    expect(queryByText('reply.missing')).not.toBeInTheDocument();
    expect(queryByRole('button', { name: /reply\.inReplyTo/ })).not.toBeInTheDocument();
  });

  test('a message keeps its DOM when it stops being repliable (an attachment is staged)', () => {
    const view = render(<ChatMessageBubble message={baseMessage} onReply={vi.fn()} />);
    const text = view.getByText('hello');
    view.rerender(<ChatMessageBubble message={baseMessage} />);
    expect(view.getByText('hello')).toBe(text);
  });

  test('the Reply action is offered only with onReply, and starts the reply', () => {
    const { queryByRole, rerender, getByRole } = render(<ChatMessageBubble message={baseMessage} />);
    expect(queryByRole('button', { name: 'reply.action' })).not.toBeInTheDocument();

    const onReply = vi.fn();
    rerender(<ChatMessageBubble message={baseMessage} onReply={onReply} />);
    fireEvent.click(getByRole('button', { name: 'reply.action' }));
    expect(onReply).toHaveBeenCalledExactlyOnceWith(baseMessage.id);
  });

  describe('swipe to reply', () => {
    // jsdom has no PointerEvent, so `pointerType` and `pointerId` would never reach the handler.
    class TestPointerEvent extends MouseEvent {
      pointerType: string;
      pointerId: number;
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerType = init.pointerType ?? '';
        this.pointerId = init.pointerId ?? 0;
      }
    }

    beforeEach(() => {
      vi.stubGlobal('PointerEvent', TestPointerEvent);
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    const drag = (element: HTMLElement, dx: number, dy: number, pointerType = 'touch') => {
      const at = (step: number) => ({
        pointerType,
        pointerId: 1,
        clientX: 100 + dx * step,
        clientY: 100 + dy * step,
      });
      fireEvent.pointerDown(element, at(0));
      fireEvent.pointerMove(element, at(0.5));
      fireEvent.pointerMove(element, at(1));
      fireEvent.pointerUp(element, at(1));
    };

    const renderSwipeable = () => {
      const onReply = vi.fn();
      const view = render(<ChatMessageBubble message={baseMessage} onReply={onReply} />);
      return { onReply, text: view.getByText('hello') };
    };

    test('a swipe to the right past the threshold starts the reply', () => {
      const { onReply, text } = renderSwipeable();
      drag(text, 80, 4);
      expect(onReply).toHaveBeenCalledExactlyOnceWith(baseMessage.id);
    });

    test('the message follows the finger and snaps back on release', () => {
      const { text } = renderSwipeable();
      fireEvent.pointerDown(text, { pointerType: 'touch', pointerId: 1, clientX: 100, clientY: 100 });
      fireEvent.pointerMove(text, { pointerType: 'touch', pointerId: 1, clientX: 140, clientY: 102 });
      expect(text.closest('[style*="translateX(40px)"]')).toBeInTheDocument();
      fireEvent.pointerUp(text, { pointerType: 'touch', pointerId: 1, clientX: 140, clientY: 102 });
      expect(text.closest('[style*="translateX"]')).not.toBeInTheDocument();
    });

    test.each([
      ['a short swipe', 40, 2, 'touch'],
      ['a mostly vertical drag', 70, 90, 'touch'],
      ['a swipe to the left', -80, 2, 'touch'],
      ['a mouse drag', 80, 2, 'mouse'],
    ])('%s does not', (_name, dx, dy, pointerType) => {
      const { onReply, text } = renderSwipeable();
      drag(text, dx, dy, pointerType);
      expect(onReply).not.toHaveBeenCalled();
    });

    test('a drag on the menu button or in its open menu does not', () => {
      const onReply = vi.fn();
      const view = render(<ChatMessageBubble message={{ ...baseMessage, isOwn: true }} onReply={onReply} />);
      const button = view.getByRole('button', { name: 'thread.messageOptions' });
      drag(button, 80, 2);
      fireEvent.click(button);
      drag(view.getByRole('menuitem', { name: 'reply.action' }), 80, 2);
      expect(onReply).not.toHaveBeenCalled();
    });

    test('lifting one finger does not finish the swipe of another', () => {
      const { onReply, text } = renderSwipeable();
      const touch = (pointerId: number, clientX: number) => ({
        pointerType: 'touch',
        pointerId,
        clientX,
        clientY: 100,
      });
      fireEvent.pointerDown(text, touch(1, 100));
      fireEvent.pointerDown(text, touch(2, 20));
      fireEvent.pointerMove(text, touch(2, 40));
      // The first finger lifts 80px right of where the second one started; neither has swiped that far.
      fireEvent.pointerUp(text, touch(1, 100));
      expect(onReply).not.toHaveBeenCalled();
      expect(text.closest('[style*="translateX(20px)"]')).toBeInTheDocument();
      fireEvent.pointerMove(text, touch(2, 100));
      fireEvent.pointerUp(text, touch(2, 100));
      expect(onReply).toHaveBeenCalledTimes(1);
    });

    test('a second finger does not take over a swipe under way', () => {
      const { onReply, text } = renderSwipeable();
      const touch = (pointerId: number, clientX: number) => ({
        pointerType: 'touch',
        pointerId,
        clientX,
        clientY: 100,
      });
      fireEvent.pointerDown(text, touch(1, 100));
      fireEvent.pointerMove(text, touch(1, 140));
      fireEvent.pointerDown(text, touch(2, 130));
      fireEvent.pointerUp(text, touch(2, 130));
      expect(text.closest('[style*="translateX(40px)"]')).toBeInTheDocument();
      fireEvent.pointerMove(text, touch(1, 180));
      fireEvent.pointerUp(text, touch(1, 180));
      expect(onReply).toHaveBeenCalledTimes(1);
      expect(text.closest('[style*="translateX"]')).not.toBeInTheDocument();
    });

    test('a swipe is not a tap: it does not reach the row around the message', () => {
      const onReply = vi.fn();
      const onRowPointerUp = vi.fn();
      const { getByText } = render(
        <div onPointerUp={onRowPointerUp}>
          <ChatMessageBubble message={baseMessage} onReply={onReply} />
        </div>
      );
      drag(getByText('hello'), 80, 2);
      expect(onReply).toHaveBeenCalledTimes(1);
      expect(onRowPointerUp).not.toHaveBeenCalled();
    });
  });
});

describe('ChatMessageBubble — edits', () => {
  test('Edit in the menu starts editing the message', () => {
    const own = { ...baseMessage, isOwn: true };
    const onEdit = vi.fn();
    const { getByRole } = render(<ChatMessageBubble message={own} onEdit={onEdit} />);
    fireEvent.click(getByRole('button', { name: 'thread.messageOptions' }));
    fireEvent.click(getByRole('menuitem', { name: 'edit.action' }));
    expect(onEdit).toHaveBeenCalledExactlyOnceWith(own.id);
  });

  test('shows a plain Edited label on an edited message', () => {
    const wrapBubble = (box: ReactElement) => <section data-testid="wrapped">{box}</section>;
    const { getByTestId, getByText, queryByText, rerender } = render(
      <ChatMessageBubble message={{ ...baseMessage, editedAtMs: 5000 }} wrapBubble={wrapBubble} />
    );
    const wrapped = getByTestId('wrapped');
    expect(wrapped).toContainElement(getByText('edit.edited'));
    expect(wrapped.querySelector('[tabindex]')).toBeNull();

    rerender(<ChatMessageBubble message={baseMessage} wrapBubble={wrapBubble} />);
    expect(queryByText('edit.edited')).not.toBeInTheDocument();
  });
});

describe('ChatMessageBubble — seen', () => {
  const seenOwn: ChatMessage = { ...baseMessage, isOwn: true, seen: {} };
  const photo = { displayName: 'photo.png', mimeType: 'image/png', url: 'https://example.test/photo.png' };

  test('a one-to-one message says it was seen, without names', () => {
    const { getByText, queryByText, rerender } = render(<ChatMessageBubble message={seenOwn} />);
    expect(getByText('seen.label')).toBeVisible();

    rerender(<ChatMessageBubble message={{ ...seenOwn, seen: undefined }} />);
    expect(queryByText(/^seen\./)).not.toBeInTheDocument();
  });

  test.each([
    [['Anna'], 'seen.by Anna'],
    [['Anna', 'Bob', 'Carl'], 'seen.by Anna, Bob, Carl'],
    [['Anna', 'Bob', 'Carl', 'Dana', 'Eve'], 'seen.by Anna, Bob, Carl +2'],
  ])('a group message names up to three readers and counts the rest: %j', (readerNames, label) => {
    const { getByText } = render(<ChatMessageBubble message={{ ...seenOwn, seen: { readerNames } }} />);
    expect(getByText(label)).toBeVisible();
  });

  test.each([
    ["someone else's", { isOwn: false }],
    ['a pending', { isPending: true }],
    ['a deleted', { deleted: true }],
  ])('%s message shows no label', (_name, overrides) => {
    const { queryByText } = render(<ChatMessageBubble message={{ ...seenOwn, ...overrides }} />);
    expect(queryByText(/^seen\./)).not.toBeInTheDocument();
  });

  test('an attachment-only message shows the label below its attachments and reactions', () => {
    const { getByText, getByRole } = render(
      <ChatMessageBubble
        message={{
          ...seenOwn,
          content: '',
          attachments: [photo],
          reactions: [{ emoji: '👍', count: 1, hasReacted: false }],
        }}
      />
    );
    const label = getByText('seen.label');
    for (const above of [
      getByRole('img', { name: 'messageAttachments.imageAlt' }),
      getByRole('button', { name: /^👍/ }),
    ])
      expect(above.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
