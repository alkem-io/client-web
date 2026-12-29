import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MAX_WAVEFORM_VALUE, type MessageAttachment } from '@/crd/components/comment/types';

const MAX_DURATION_MS = 900_000;
const WAVEFORM_LENGTH = 100;

/** Opus in the containers the chat accepts, the one Element records in first. */
const VOICE_FORMATS = [
  { mimeType: 'audio/ogg;codecs=opus', fileType: 'audio/ogg', extension: '.ogg' },
  { mimeType: 'audio/webm;codecs=opus', fileType: 'audio/webm', extension: '.webm' },
];

type VoiceFormat = (typeof VOICE_FORMATS)[number];
type Recording = {
  recorder: MediaRecorder;
  format: VoiceFormat;
  startedAt: number;
  chunks: Blob[];
  cap: ReturnType<typeof setTimeout>;
};

const supportedFormat = (): VoiceFormat | undefined =>
  navigator.mediaDevices && typeof MediaRecorder !== 'undefined'
    ? VOICE_FORMATS.find(({ mimeType }) => MediaRecorder.isTypeSupported(mimeType))
    : undefined;

const stopTracks = (stream: MediaStream) => {
  for (const track of stream.getTracks()) track.stop();
};

/** The loudness peaks of a recording, scaled to its loudest one; empty when the browser cannot decode it. */
const waveformOf = async (file: File): Promise<number[]> => {
  try {
    // The low sample rate keeps a long recording small in memory.
    const decoded = await new OfflineAudioContext(1, 1, 8000).decodeAudioData(await file.arrayBuffer());
    const data = decoded.getChannelData(0);
    const peaks = new Array<number>(WAVEFORM_LENGTH).fill(0);
    for (let index = 0; index < data.length; index++) {
      const bucket = Math.floor((index * WAVEFORM_LENGTH) / data.length);
      peaks[bucket] = Math.max(peaks[bucket], Math.abs(data[index]));
    }
    const max = Math.max(...peaks);
    return max > 0 ? peaks.map(peak => Math.round((peak / max) * MAX_WAVEFORM_VALUE)) : peaks;
  } catch {
    return [];
  }
};

type UseVoiceMessageParams = {
  onRecorded: (file: File, voice: NonNullable<MessageAttachment['voice']>) => void;
  /** The microphone could not be opened, or the browser ended the recording. */
  onUnavailable: () => void;
};

/** Records one voice message at a time. `startedAt` is set until the recording is handed over or dropped. */
export const useVoiceMessage = ({ onRecorded, onUnavailable }: UseVoiceMessageParams) => {
  const [startedAt, setStartedAt] = useState<number>();
  const recording = useRef<Recording>(undefined);
  const pending = useRef(false);
  const disposed = useRef(false);
  const callbacks = useRef({ onRecorded, onUnavailable });
  useLayoutEffect(() => {
    callbacks.current = { onRecorded, onUnavailable };
  });

  const clear = () => {
    recording.current = undefined;
    setStartedAt(undefined);
  };

  /** Ends a running recording; `onStop` decides what becomes of it. */
  const stop = (onStop: (stopped: Recording) => void) => {
    const current = recording.current;
    if (!current || current.recorder.state === 'inactive') return;
    clearTimeout(current.cap);
    current.recorder.onstop = () => onStop(current);
    current.recorder.stop();
    stopTracks(current.recorder.stream);
  };

  const cancel = () => stop(clear);

  const finish = () => {
    const finishedAt = Date.now();
    stop(async ({ format, chunks, startedAt }) => {
      const file = new File(chunks, `Voice message${format.extension}`, { type: format.fileType });
      const waveform = await waveformOf(file);
      if (disposed.current) return;
      clear();
      callbacks.current.onRecorded(file, { durationMs: Math.max(1, finishedAt - startedAt), waveform });
    });
  };

  const format = supportedFormat();

  const start = async () => {
    if (!format || pending.current || recording.current) return;
    pending.current = true;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => undefined);
    pending.current = false;
    if (!stream) {
      callbacks.current.onUnavailable();
      return;
    }
    if (disposed.current) {
      stopTracks(stream);
      return;
    }
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType: format.mimeType, audioBitsPerSecond: 32000 });
      recorder.start();
    } catch {
      stopTracks(stream);
      callbacks.current.onUnavailable();
      return;
    }
    const chunks: Blob[] = [];
    const cap = setTimeout(finish, MAX_DURATION_MS);
    recorder.ondataavailable = event => chunks.push(event.data);
    // Neither `finish` nor `cancel` stopped it: the browser did.
    recorder.onstop = () => {
      clearTimeout(cap);
      stopTracks(stream);
      clear();
      callbacks.current.onUnavailable();
    };
    const now = Date.now();
    recording.current = { recorder, format, startedAt: now, chunks, cap };
    setStartedAt(now);
  };

  useEffect(() => {
    disposed.current = false;
    return () => {
      disposed.current = true;
      cancel();
    };
  }, []);

  return { supported: format !== undefined, startedAt, start, cancel, finish };
};
