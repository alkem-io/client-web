import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useVoiceMessage } from './useVoiceMessage';

const WEBM = 'audio/webm;codecs=opus';
const OGG = 'audio/ogg;codecs=opus';

/** The smallest recording there is: an Opus header and one packet. */
const RECORDED = new Uint8Array([0x63, 0xa2, 0x81, 1, 0xa3, 0x85, 0x81, 0, 0, 0x80, 0xf8]);

const isTypeSupported = vi.fn<(mimeType: string) => boolean>();
const getUserMedia = vi.fn();
const decodeAudioData = vi.fn();
const stopTrack = vi.fn();
const recorders: StubRecorder[] = [];
let recorded = [RECORDED];

class StubRecorder {
  static isTypeSupported = isTypeSupported;
  state = 'inactive';
  ondataavailable?: (event: { data: Blob }) => void;
  onstop?: () => void;
  constructor(
    readonly stream: MediaStream,
    readonly options: MediaRecorderOptions
  ) {
    recorders.push(this);
  }
  start() {
    this.state = 'recording';
  }
  // Inactive at once, with the data and the stop event in a later task, as in a browser.
  stop() {
    this.state = 'inactive';
    setTimeout(() => {
      this.ondataavailable?.({ data: new Blob(recorded) });
      this.onstop?.();
    });
  }
}

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(settle => {
    resolve = settle;
  });
  return { promise, resolve };
};
const stream = { getTracks: () => [{ stop: stopTrack }, { stop: stopTrack }] };
const samples = (data: Float32Array) => ({ getChannelData: () => data });
const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

const renderVoice = () => {
  const onRecorded = vi.fn();
  const onUnavailable = vi.fn();
  const view = renderHook(() => useVoiceMessage({ onRecorded, onUnavailable }));
  // Not awaited: the microphone may be granted only later.
  const start = () => {
    act(() => void view.result.current.start());
    return advance(0);
  };
  return { ...view, onRecorded, onUnavailable, start };
};

describe('useVoiceMessage', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    recorders.length = 0;
    recorded = [RECORDED];
    stopTrack.mockReset();
    isTypeSupported.mockReset().mockImplementation(mimeType => mimeType === WEBM);
    getUserMedia.mockReset().mockResolvedValue(stream);
    decodeAudioData.mockReset().mockResolvedValue(samples(new Float32Array(1000).fill(0.25).fill(-0.5, 500)));
    vi.stubGlobal('MediaRecorder', StubRecorder);
    vi.stubGlobal(
      'OfflineAudioContext',
      class {
        decodeAudioData = decodeAudioData;
      }
    );
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('cancel yields no recording', async () => {
    const { result, onRecorded, onUnavailable, start } = renderVoice();
    await start();
    expect(result.current.startedAt).toBe(Date.now());

    act(() => result.current.cancel());
    await advance(1_000_000);
    expect(stopTrack).toHaveBeenCalledTimes(2);
    expect(result.current.startedAt).toBeUndefined();
    expect(onRecorded).not.toHaveBeenCalled();
    expect(onUnavailable).not.toHaveBeenCalled();
  });

  it('yields the recording as a voice file', async () => {
    const decode = deferred<ReturnType<typeof samples>>();
    decodeAudioData.mockReturnValue(decode.promise);
    const { result, onRecorded, onUnavailable, start } = renderVoice();
    await start();
    expect(recorders[0].options).toEqual({ mimeType: WEBM, audioBitsPerSecond: 32000 });

    await advance(3200);
    expect(result.current.isSending).toBe(false);
    act(() => result.current.finish());
    await advance(100);
    expect(stopTrack).toHaveBeenCalledTimes(2);
    expect(decodeAudioData).toHaveBeenCalledTimes(1);
    expect(result.current.startedAt).toBeDefined();
    expect(result.current.isSending).toBe(true);
    act(() => {
      result.current.finish();
      result.current.cancel();
    });
    await advance(100);
    expect(result.current.startedAt).toBeDefined();
    expect(onRecorded).not.toHaveBeenCalled();

    decode.resolve(samples(new Float32Array(1000).fill(0.25).fill(-0.5, 500)));
    await advance(1_000_000);
    expect(onRecorded).toHaveBeenCalledExactlyOnceWith(expect.any(File), {
      durationMs: 3200,
      waveform: [...Array(50).fill(512), ...Array(50).fill(1024)],
    });
    const file: File = onRecorded.mock.calls[0][0];
    expect(file).toMatchObject({ name: 'Voice message.ogg', type: 'audio/ogg' });
    expect(await file.slice(0, 4).text()).toBe('OggS');
    expect(result.current.isSending).toBe(false);
    expect(result.current.startedAt).toBeUndefined();
    expect(onUnavailable).not.toHaveBeenCalled();

    isTypeSupported.mockReturnValue(true);
    const both = renderVoice();
    await both.start();
    act(() => both.result.current.finish());
    await advance(100);
    expect(recorders[1].options.mimeType).toBe(OGG);
    expect(both.onRecorded.mock.calls[0][0]).toMatchObject({
      name: 'Voice message.ogg',
      type: 'audio/ogg',
      size: RECORDED.length,
    });
  });

  it('finishes when the 15:00 cap is reached', async () => {
    const { onRecorded, start } = renderVoice();
    await start();
    await advance(899_999);
    expect(recorders[0].state).toBe('recording');
    await advance(1000);
    expect(onRecorded).toHaveBeenCalledExactlyOnceWith(
      expect.any(File),
      expect.objectContaining({ durationMs: 900_000 })
    );
  });

  it.each(['NotAllowedError', 'NotFoundError', 'NotReadableError'])(
    'reports an unavailable microphone and records nothing (%s)',
    async name => {
      getUserMedia.mockRejectedValue(new DOMException('', name));
      const { result, onRecorded, onUnavailable, start } = renderVoice();
      await start();
      expect(onUnavailable).toHaveBeenCalledTimes(1);
      expect(recorders).toHaveLength(0);
      expect(onRecorded).not.toHaveBeenCalled();
      expect(result.current.startedAt).toBeUndefined();
    }
  );

  it('discards a recording the browser stops on its own', async () => {
    const { result, onRecorded, onUnavailable, start } = renderVoice();
    await start();
    recorders[0].stop();
    await advance(1_000_000);
    expect(onUnavailable).toHaveBeenCalledTimes(1);
    expect(onRecorded).not.toHaveBeenCalled();
    expect(stopTrack).toHaveBeenCalledTimes(2);
    expect(result.current.startedAt).toBeUndefined();
  });

  it.each([WEBM, OGG])('sends nothing when the browser recorded no audio (%s)', async recordable => {
    isTypeSupported.mockImplementation(type => type === recordable);
    recorded = [];
    const { result, onRecorded, onUnavailable, start } = renderVoice();
    await start();
    act(() => result.current.finish());
    await advance(100);
    expect(onUnavailable).toHaveBeenCalledTimes(1);
    expect(onRecorded).not.toHaveBeenCalled();
    expect(result.current.startedAt).toBeUndefined();
  });

  it('releases the microphone when the recorder will not start', async () => {
    vi.spyOn(StubRecorder.prototype, 'start').mockImplementationOnce(() => {
      throw new DOMException('', 'NotSupportedError');
    });
    const { result, onRecorded, onUnavailable, start } = renderVoice();
    await start();
    expect(onUnavailable).toHaveBeenCalledTimes(1);
    expect(stopTrack).toHaveBeenCalledTimes(2);
    expect(result.current.startedAt).toBeUndefined();

    // The failed attempt leaves no cap timer behind to cut the next recording short.
    await advance(1000);
    await start();
    await advance(899_500);
    expect(onRecorded).not.toHaveBeenCalled();
    await advance(1000);
    expect(onRecorded).toHaveBeenCalledTimes(1);
  });

  it('sends an empty waveform when decoding fails', async () => {
    decodeAudioData.mockRejectedValueOnce(new DOMException('', 'EncodingError'));
    const failed = renderVoice();
    await failed.start();
    act(() => failed.result.current.finish());
    await advance(100);
    expect(failed.onRecorded).toHaveBeenCalledExactlyOnceWith(
      expect.any(File),
      expect.objectContaining({ waveform: [] })
    );

    decodeAudioData.mockResolvedValueOnce(samples(new Float32Array(1000)));
    const silent = renderVoice();
    await silent.start();
    act(() => silent.result.current.finish());
    await advance(100);
    expect(silent.onRecorded.mock.calls[0][1].waveform).toEqual(Array(100).fill(0));
  });

  it('is unsupported without an Opus recorder', () => {
    expect(renderVoice().result.current.supported).toBe(true);
    isTypeSupported.mockReturnValue(false);
    expect(renderVoice().result.current.supported).toBe(false);
    vi.stubGlobal('MediaRecorder', undefined);
    expect(renderVoice().result.current.supported).toBe(false);
  });

  it.each(['while recording', 'before the microphone is granted'])(
    'stops the microphone when the thread unmounts mid-recording (%s)',
    async when => {
      const granted = deferred<typeof stream>();
      getUserMedia.mockReturnValue(granted.promise);
      const { unmount, onRecorded, onUnavailable, start } = renderVoice();
      await start();
      await start();
      expect(getUserMedia).toHaveBeenCalledExactlyOnceWith({ audio: true });
      if (when === 'while recording') {
        granted.resolve(stream);
        await advance(1000);
        expect(recorders).toHaveLength(1);
        unmount();
      } else {
        unmount();
        granted.resolve(stream);
      }
      await advance(1_000_000);
      expect(stopTrack).toHaveBeenCalledTimes(2);
      expect(recorders).toHaveLength(when === 'while recording' ? 1 : 0);
      expect(onRecorded).not.toHaveBeenCalled();
      expect(onUnavailable).not.toHaveBeenCalled();
    }
  );
});
