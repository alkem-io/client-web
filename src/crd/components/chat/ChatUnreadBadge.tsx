import { cn } from '@/crd/lib/utils';

type ChatUnreadBadgeProps = {
  count: number;
  /** Where the badge sits on its button. */
  className: string;
};

/** The unread count on a chat button. Hidden from screen readers: the button says it in words. */
export function ChatUnreadBadge({ count, className }: ChatUnreadBadgeProps) {
  return (
    <span
      aria-hidden="true"
      data-slot="chat-unread-badge"
      className={cn(
        'absolute flex size-5 items-center justify-center rounded-full border-2 border-background bg-destructive text-badge text-white',
        className
      )}
    >
      {count > 9 ? '9+' : count}
    </span>
  );
}
