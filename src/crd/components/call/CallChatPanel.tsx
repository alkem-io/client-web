import { ChevronLeft } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { useElapsedTime } from '@/crd/hooks/useElapsedTime';

type CallChatPanelProps = {
  /** Accessible name of the chat region. */
  label: string;
  backToCallLabel: string;
  onBackToCall: () => void;
  /** When the call started (epoch ms). The running time is left out when unknown. */
  startedAt?: number;
  /** The conversation itself. */
  children: ReactNode;
};

/**
 * The chat of a call, for the `sidePanel` of `CallOverlay`: a column beside the call from `md` up. On a narrower
 * window there is no room for both, so it covers the call, under a bar that leads back to it. Takes focus when shown.
 */
export function CallChatPanel({ label, backToCallLabel, onBackToCall, startedAt, children }: CallChatPanelProps) {
  const elapsed = useElapsedTime(startedAt);
  const panelRef = useRef<HTMLElement>(null);
  // The panel and not its composer: that may still be loading, and would raise a phone's keyboard over the messages.
  useEffect(() => panelRef.current?.focus(), []);
  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      aria-label={label}
      data-testid="call-chat-panel"
      className="absolute inset-0 z-10 flex flex-col bg-background outline-none md:static md:w-[360px] md:shrink-0 md:border-l md:border-border"
    >
      <button
        type="button"
        onClick={onBackToCall}
        className="flex shrink-0 items-center gap-1.5 bg-success px-3 py-2.5 text-caption font-semibold text-success-foreground hover:bg-success/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:hidden"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
        <span className="flex-1 text-left">{backToCallLabel}</span>
        <span className="tabular-nums">{elapsed}</span>
      </button>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  );
}
