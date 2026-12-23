import { MessageCircle } from 'lucide-react';
import { cn } from '@/crd/lib/utils';
import { callHeaderIconButtonClass } from './CallOverlay';

type CallChatToggleProps = {
  open: boolean;
  /** What a press does now: show or hide the chat. */
  label: string;
  /** The conversation has unread messages: while the chat is hidden, a dot shows it and the name says it. */
  hasUnread: boolean;
  newMessagesLabel: string;
  onToggle: () => void;
};

/** The call window's button for the chat beside the call; goes in the `headerActions` of `CallOverlay`. */
export function CallChatToggle({ open, label, hasUnread, newMessagesLabel, onToggle }: CallChatToggleProps) {
  const showUnread = hasUnread && !open;
  return (
    <button
      type="button"
      aria-label={showUnread ? `${label}, ${newMessagesLabel}` : label}
      aria-expanded={open}
      onClick={onToggle}
      data-testid="call-chat-toggle"
      className={cn(callHeaderIconButtonClass, 'relative', open && 'bg-accent text-accent-foreground')}
    >
      <MessageCircle aria-hidden="true" className="size-4" />
      {showUnread && (
        <span
          aria-hidden="true"
          data-testid="call-chat-unread-dot"
          className="absolute top-1 right-1 size-2 rounded-full bg-destructive ring-2 ring-background"
        />
      )}
    </button>
  );
}
