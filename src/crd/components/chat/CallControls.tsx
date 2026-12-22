import { Tooltip, TooltipContent, TooltipTrigger } from '@/crd/primitives/tooltip';
import CallAudioVideoIcon from './icons/call-audio-video.svg?react';

/** Same footprint as the conversation's options trigger, so the header icons line up. */
export const chatHeaderIconButtonClass =
  'flex size-9 sm:size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

/** Phones get the larger touch-friendly icon; from the `sm` breakpoint up, the compact desktop size. */
export const chatHeaderIconClass = 'size-6 sm:size-4';
/** As `chatHeaderIconClass`, for the header glyphs whose desktop size is one step larger. */
export const chatHeaderLargeIconClass = 'size-6 sm:size-5';

type CallControlsProps = {
  label: string;
  onStart: () => void;
};

/**
 * The one start-call button in a conversation header. The call starts with the camera off;
 * the camera is turned on inside the call, so there is no separate video button.
 */
export function CallControls({ label, onStart }: CallControlsProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild={true}>
        <button
          type="button"
          aria-label={label}
          onClick={onStart}
          data-testid="call-start"
          className={chatHeaderIconButtonClass}
        >
          <CallAudioVideoIcon aria-hidden="true" className={chatHeaderLargeIconClass} />
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
