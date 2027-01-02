import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CallChat from './CallChat';

const harness = vi.hoisted(() => ({ thread: vi.fn(), useThread: vi.fn(() => ({ threadProps: {} })) }));
const conversation = {
  id: 'c1',
  displayName: 'Workshop Planning',
  isGroup: true,
  isGuidance: false,
  members: [
    { id: 'me', displayName: 'Me' },
    { id: 'u2', displayName: 'Sarah Chen' },
  ],
};

vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ userModel: { id: 'me' } }),
}));

vi.mock('./useUnifiedConversations', () => ({ useUnifiedConversations: () => ({ conversations: [conversation] }) }));
vi.mock('./useConversationThread', () => ({ useConversationThread: harness.useThread }));
vi.mock('./ConversationThread', () => ({
  ConversationThread: (props: unknown) => {
    harness.thread(props);
    return null;
  },
}));

describe('CallChat', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('tells the thread whether it is in view, so a hidden chat marks nothing read', () => {
    const { rerender } = render(<CallChat conversationId="c1" inView={true} />);
    expect(harness.useThread).toHaveBeenLastCalledWith('c1', conversation, true);
    rerender(<CallChat conversationId="c1" inView={false} />);
    expect(harness.useThread).toHaveBeenLastCalledWith('c1', conversation, false);
  });

  it('names the conversation above the messages', () => {
    render(<CallChat conversationId="c1" inView={true} />);
    expect(screen.getByRole('heading', { name: 'Workshop Planning' })).toBeInTheDocument();
  });

  it('in the app offers no link that would replace the page and end the call', () => {
    vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
    render(<CallChat conversationId="c1" inView={true} />);
    expect(harness.thread).toHaveBeenLastCalledWith(expect.objectContaining({ newTabLinks: 'externalElseText' }));
  });

  it('in a browser opens every web link in a new tab', () => {
    render(<CallChat conversationId="c1" inView={true} />);
    expect(harness.thread).toHaveBeenLastCalledWith(expect.objectContaining({ newTabLinks: 'all' }));
  });
});
