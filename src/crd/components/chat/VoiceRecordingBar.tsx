import { Send, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNow } from '@/crd/hooks/useNow';
import { formatVoiceDuration } from '@/crd/lib/voice';
import { Button } from '@/crd/primitives/button';

type VoiceRecordingBarProps = {
  /** When the recording started (epoch ms). */
  startedAt: number;
  onCancel: () => void;
  onSend: () => void;
};

/** Takes the composer's place while a voice message is being recorded. */
export function VoiceRecordingBar({ startedAt, onCancel, onSend }: VoiceRecordingBarProps) {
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
        className="size-8"
        aria-label={t('voice.cancel')}
        onClick={onCancel}
      >
        <X aria-hidden="true" className="size-4" />
      </Button>
      <Button
        type="button"
        size="icon"
        className="size-8"
        autoFocus={true}
        aria-label={t('voice.send')}
        onClick={onSend}
      >
        <Send aria-hidden="true" className="size-4" />
      </Button>
    </section>
  );
}
