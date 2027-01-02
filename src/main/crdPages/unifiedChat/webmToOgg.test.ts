import { describe, expect, it } from 'vitest';
import { webmToOgg } from './webmToOgg';

/** 1.4 seconds of Chrome's fake microphone, as its MediaRecorder writes it: with open-ended Segment and Cluster sizes. */
const CHROME_RECORDING =
  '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';

const bytesOf = (base64: string) => Uint8Array.from(atob(base64), char => char.charCodeAt(0));
const textOf = (bytes: Uint8Array) => String.fromCharCode(...bytes);

const readPage = (page: Uint8Array) => {
  const view = new DataView(page.buffer);
  const lengths = page.subarray(27, 27 + page[26]);
  const packets: Uint8Array[] = [];
  let start = 27 + lengths.length;
  let end = start;
  for (const length of lengths) {
    end += length;
    if (length === 255) continue;
    packets.push(page.subarray(start, end));
    start = end;
  }
  return {
    capture: textOf(page.subarray(0, 4)),
    flags: page[5],
    samples: Number(view.getBigUint64(6, true)),
    sequence: view.getUint32(18, true),
    checksum: view.getUint32(22, true),
    packets,
    complete: end === page.length,
  };
};

const element = (id: number[], content: number[]) => [...id, 0x80 | content.length, ...content];
const OPUS_HEAD = element([0x63, 0xa2], [1, 2, 3]);
const block = (packet: number[]) => element([0xa3], [0x81, 0, 0, 0x80, ...packet]);
const convert = (webm: number[]) => webmToOgg(Uint8Array.from(webm).buffer).map(readPage);

describe('webmToOgg', () => {
  it('moves the audio of a browser recording into Ogg pages', () => {
    const pages = webmToOgg(bytesOf(CHROME_RECORDING).buffer).map(readPage);

    expect(pages.every(page => page.capture === 'OggS' && page.complete)).toBe(true);
    expect(pages.map(page => page.sequence)).toEqual(pages.map((_, index) => index));
    expect(pages.map(page => page.flags)).toEqual([2, 0, 0, 4]);
    expect(textOf(pages[0].packets[0].subarray(0, 8))).toBe('OpusHead');
    expect(textOf(pages[1].packets[0].subarray(0, 8))).toBe('OpusTags');
    expect(pages[0].checksum).toBe(618_228_868);
    expect(pages[2].checksum).toBe(1_993_745_976);
    expect(pages[2].packets).toHaveLength(17);
    expect(pages.map(page => page.samples)).toEqual([0, 0, 48_960, 66_240]);
  });

  it.each([
    ['2.5 ms', [0x80], 120],
    ['20 ms', [0xf8], 960],
    ['60 ms', [0x18], 2880],
    ['20 ms, hybrid', [0x68], 960],
    ['two frames of 20 ms', [0xf9], 1920],
    ['three frames of 20 ms', [0xfb, 3], 2880],
  ])('counts the samples of a packet of %s', (_, packet, samples) => {
    expect(convert([...OPUS_HEAD, ...block(packet)])[2].samples).toBe(samples);
  });

  it('keeps a packet whole when its length is a multiple of 255', () => {
    const packet = [0xf8, ...new Array<number>(254).fill(7)];
    // The block is 259 bytes, a size WebM writes in two.
    const [, , audio] = convert([...OPUS_HEAD, 0xa3, 0x41, 0x03, 0x81, 0, 0, 0x80, ...packet, ...block([0xf8])]);
    expect(audio.packets.map(({ length }) => length)).toEqual([255, 1]);
  });

  it('starts a new page when one is full, as with the 2.5 ms packets Safari records', () => {
    const pages = convert([...OPUS_HEAD, ...Array.from({ length: 300 }, () => block([0x80, 1])).flat()]);
    expect(pages.map(({ packets }) => packets.length)).toEqual([1, 1, 255, 45]);
    expect(pages.every(({ complete }) => complete)).toBe(true);
    expect(pages.map(({ samples }) => samples)).toEqual([0, 0, 255 * 120, 300 * 120]);
    expect(pages.map(({ flags }) => flags)).toEqual([2, 0, 0, 4]);
  });

  it('refuses a recording without audio', () => {
    expect(() => webmToOgg(new ArrayBuffer(0))).toThrow();
    expect(() => convert(OPUS_HEAD)).toThrow();
  });
});
