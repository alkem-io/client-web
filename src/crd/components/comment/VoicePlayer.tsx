import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/crd/lib/utils';
import { formatVoiceDuration } from '@/crd/lib/voice';
import type { MessageAttachment } from './types';

const BAR_COUNT = 40;

/** Exactly BAR_COUNT heights in 0..1: each bar is the loudest peak of its waveform slice, against the loudest of
 *  all, so a quiet recording still shows its shape. An empty or silent waveform gives flat bars. */
const barsOf = (waveform: number[]): number[] => {
  const loudest = Math.max(1, ...waveform);
  return Array.from({ length: BAR_COUNT }, (_, index) => {
    const start = Math.floor((index * waveform.length) / BAR_COUNT);
    const end = Math.max(Math.floor(((index + 1) * waveform.length) / BAR_COUNT), start + 1);
    return Math.max(0, ...waveform.slice(start, end)) / loudest;
  });
};

type VoicePlayerProps = {
  src: string;
  voice: NonNullable<MessageAttachment['voice']>;
  /** The reader's own message, coloured like their text bubbles. */
  isOwn: boolean;
  onError: () => void;
};

/** A voice message in one line: play, a waveform that fills as it plays and seeks where it is pressed, and the time. */
export function VoicePlayer({ src, voice, isOwn, onError }: VoicePlayerProps) {
  const { t } = useTranslation('crd-common');
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [measured, setMeasured] = useState<number>();
  // The file knows its own length better than the message does, but only once it has loaded.
  const seconds = measured ?? (voice.durationMs ?? 0) / 1000;
  const reached = seconds > 0 ? Math.min(position / seconds, 1) * BAR_COUNT : 0;

  // `timeupdate` comes about four times a second, which would move a short message in jumps.
  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function follow() {
      setPosition(audioRef.current?.currentTime ?? 0);
      frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      return;
    }
    // One voice at a time.
    for (const other of document.querySelectorAll<HTMLAudioElement>('audio[data-voice-player]')) {
      if (other !== audio) other.pause();
    }
    // A file that cannot be played also fires `error`, which is what gets handled.
    void audio.play().catch(() => {});
  };

  const seek = (bar: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = (bar / BAR_COUNT) * seconds;
    setPosition(audio.currentTime);
  };

  const started = playing || position > 0;
  // At rest the length is rounded, and never 0:00 for a message that has sound in it.
  const time = formatVoiceDuration(started ? position * 1000 : Math.max(1, Math.round(seconds)) * 1000);

  return (
    <div
      className={cn(
        'flex w-64 max-w-full items-center gap-2.5 rounded-2xl py-2 pr-3 pl-2',
        isOwn ? 'bg-primary/15' : 'bg-muted'
      )}
    >
      {/* biome-ignore lint/a11y/useMediaCaption: no caption track is available for voice messages */}
      <audio
        ref={audioRef}
        data-voice-player=""
        src={src}
        preload="none"
        onLoadedMetadata={event => {
          const { duration } = event.currentTarget;
          if (Number.isFinite(duration) && duration > 0) setMeasured(duration);
        }}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setPosition(0);
        }}
        onError={onError}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={t(playing ? 'messageAttachments.pauseVoice' : 'messageAttachments.playVoice')}
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-[background-color,transform] hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:active:scale-95"
      >
        {playing ? (
          <Pause aria-hidden="true" className="size-3.5 fill-current" />
        ) : (
          // The triangle's weight is on its left; the nudge centres it by eye.
          <Play aria-hidden="true" className="ml-0.5 size-3.5 fill-current" />
        )}
      </button>
      <div className="relative h-7 min-w-0 flex-1 rounded-sm has-focus-visible:ring-2 has-focus-visible:ring-ring">
        <div aria-hidden="true" className="flex h-full items-center justify-between">
          {barsOf(voice.waveform).map((height, index) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: a fixed-length strip whose bars never reorder
              key={index}
              data-voice-bar={index < reached ? 'played' : ''}
              className={cn(
                'w-0.5 rounded-full transition-colors duration-150',
                index < reached ? 'bg-primary' : 'bg-muted-foreground/40'
              )}
              style={{ height: `${Math.max(height, 0.1) * 100}%` }}
            />
          ))}
        </div>
        <input
          type="range"
          min={0}
          max={BAR_COUNT}
          step={1}
          value={Math.round(reached)}
          disabled={seconds === 0}
          onChange={event => seek(event.currentTarget.valueAsNumber)}
          aria-label={t('messageAttachments.seekVoice')}
          aria-valuetext={formatVoiceDuration(position * 1000)}
          className="absolute inset-0 m-0 size-full cursor-pointer opacity-0 disabled:cursor-default"
        />
      </div>
      {(seconds > 0 || started) && (
        <span className="min-w-8 shrink-0 text-right text-caption tabular-nums text-muted-foreground">{time}</span>
      )}
    </div>
  );
}
