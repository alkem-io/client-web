import type { ReactNode } from 'react';

type CallChatHeaderProps = {
  /** The conversation's avatar; decorative, the title names the conversation. */
  avatar: ReactNode;
  title: string;
};

/** Which conversation the chat of a call shows: its avatar and name, fixed above the messages. */
export function CallChatHeader({ avatar, title }: CallChatHeaderProps) {
  return (
    <div data-testid="call-chat-header" className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2">
      <span className="shrink-0">{avatar}</span>
      <h2 className="min-w-0 flex-1 truncate text-body-emphasis" title={title}>
        {title}
      </h2>
    </div>
  );
}
