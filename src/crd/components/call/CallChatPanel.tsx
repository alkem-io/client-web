import { ChevronLeft } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { useElapsedTime } from '@/crd/hooks/useElapsedTime';
import { cn } from '@/crd/lib/utils';

type CallChatPanelProps = {
  /** Hidden, the panel keeps its content mounted and its size, out of reach of keyboard and assistive technology. */
  open: boolean;
  /** Accessible name of the chat region. */
  label: string;
  backToCallLabel: string;
  onBackToCall: () => void;
  /** When the call started (epoch ms). The running time is left out when unknown. */
  startedAt?: number;
  /** The conversation itself; fills the height left. */
  children: ReactNode;
};

/**
 * The chat of a call, for the `sidePanel` of `CallOverlay`: a column beside the call from 56rem up. On a narrower
 * window there is no room for both, so it covers the call, under a bar that leads back to it. Takes focus when shown.
 */
export function CallChatPanel({ open, label, backToCallLabel, onBackToCall, startedAt, children }: CallChatPanelProps) {
  const elapsed = useElapsedTime(startedAt);
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    // The panel and not its composer: that may still be loading, and would raise a phone's keyboard over the messages.
    if (open) panelRef.current?.focus();
    // A video left playing would sound on over the call, with nothing on screen to stop it.
    else for (const video of panelRef.current?.querySelectorAll('video') ?? []) video.pause();
  }, [open]);
  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      aria-label={label}
      data-testid="call-chat-panel"
      data-chat=""
      className={cn(
        'absolute inset-0 z-10 flex flex-col bg-background outline-none min-[56rem]:w-[360px] min-[56rem]:shrink-0 min-[56rem]:border-l min-[56rem]:border-border',
        // `invisible` and not `hidden`: the thread measures its rows to keep the reader's place.
        open ? 'min-[56rem]:static' : 'invisible'
      )}
    >
      <button
        type="button"
        onClick={onBackToCall}
        className="flex shrink-0 items-center gap-1.5 border-b border-success/30 bg-success/10 px-3 py-2.5 text-caption font-semibold text-foreground hover:bg-success/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring min-[56rem]:hidden"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
        <span className="flex-1 text-left">{backToCallLabel}</span>
        <span className="tabular-nums">{elapsed}</span>
      </button>
      {children}
    </section>
  );
}
