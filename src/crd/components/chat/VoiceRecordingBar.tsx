import { Send, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNow } from '@/crd/hooks/useNow';
import { formatVoiceDuration } from '@/crd/lib/voice';
import { Button } from '@/crd/primitives/button';

type VoiceRecordingBarProps = {
  /** When the recording started (epoch ms). */
  startedAt: number;
  /** The recording has been sent and is being prepared: too late to cancel it or send it again. */
  isSending?: boolean;
  onCancel: () => void;
  onSend: () => void;
};

// Not `disabled`, which would take the focus off Send and out of the chat.
const BUTTON = 'size-8 aria-disabled:pointer-events-none aria-disabled:opacity-50';

/** Takes the composer's place while a voice message is being recorded. */
export function VoiceRecordingBar({ startedAt, isSending = false, onCancel, onSend }: VoiceRecordingBarProps) {
  const { t } = useTranslation('crd-chat');
  const now = useNow(1000);

  return (
    <section
      aria-label={t('voice.recording')}
      className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5"
    >
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-destructive motion-safe:animate-pulse" />
      <span className="min-w-0 flex-1 text-body tabular-nums">{formatVoiceDuration(Math.max(0, now - startedAt))}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={BUTTON}
        aria-label={t('voice.cancel')}
        aria-disabled={isSending}
        onClick={isSending ? undefined : onCancel}
      >
        <X aria-hidden="true" className="size-4" />
      </Button>
      <Button
        type="button"
        size="icon"
        className={BUTTON}
        autoFocus={true}
        aria-label={t('voice.send')}
        aria-disabled={isSending}
        onClick={isSending ? undefined : onSend}
      >
        <Send aria-hidden="true" className="size-4" />
      </Button>
    </section>
  );
}
