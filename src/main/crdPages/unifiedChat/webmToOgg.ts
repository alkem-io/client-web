/** The WebM elements that only wrap others. A recorder may leave their size open, so they are stepped into, not over. */
const CONTAINERS = new Set([
  0x18538067, // Segment
  0x1f43b675, // Cluster
  0x1654ae6b, // Tracks
  0xae, // TrackEntry
  0xa0, // BlockGroup
]);
const CODEC_PRIVATE = 0x63a2;
const SIMPLE_BLOCK = 0xa3;
const BLOCK = 0xa1;

const SAMPLE_RATE = 48_000;
const FIRST_PAGE = 2;
const LAST_PAGE = 4;
/** A page counts its packets' lengths in one byte. */
const MAX_LENGTHS = 255;

/** A WebM number: the leading zero bits of its first byte give its length. */
const readNumber = (data: Uint8Array, at: number) => {
  const length = Math.clz32(data[at]) - 23;
  let withMarker = 0;
  for (const byte of data.subarray(at, at + length)) withMarker = withMarker * 256 + byte;
  return { withMarker, value: withMarker - 2 ** (7 * length), end: at + length };
};

/** The Opus header and packets of a browser's audio recording, which holds one track and one packet per block. */
const readWebm = (data: Uint8Array) => {
  let head: Uint8Array | undefined;
  const packets: Uint8Array[] = [];
  for (let at = 0; at < data.length; ) {
    const id = readNumber(data, at);
    const size = readNumber(data, id.end);
    if (CONTAINERS.has(id.withMarker)) {
      at = size.end;
      continue;
    }
    at = size.end + size.value;
    const content = data.subarray(size.end, at);
    if (id.withMarker === CODEC_PRIVATE) head = content;
    // A block starts with its track number (one byte), its time (two) and its flags (one).
    if (id.withMarker === SIMPLE_BLOCK || id.withMarker === BLOCK) packets.push(content.subarray(4));
  }
  return { head, packets };
};

/** How many samples an Opus packet decodes to (RFC 6716, section 3.1). */
const samplesIn = (packet: Uint8Array) => {
  const config = packet[0] >> 3;
  const frameCode = packet[0] & 3;
  const frames = frameCode === 0 ? 1 : frameCode === 3 ? packet[1] & 63 : 2;
  if (config < 12) return frames * [480, 960, 1920, 2880][config & 3];
  if (config < 16) return frames * [480, 960][config & 1];
  return frames * [120, 240, 480, 960][config & 3];
};

const checksum = (page: Uint8Array) => {
  let crc = 0;
  for (const byte of page) {
    crc ^= byte << 24;
    for (let bit = 0; bit < 8; bit++) crc = crc < 0 ? (crc << 1) ^ 0x04c11db7 : crc << 1;
  }
  return crc >>> 0;
};

/** The length of a packet as Ogg writes it: 255 for as long as it lasts, then the rest. */
const lacing = (packet: Uint8Array) => [
  ...new Array<number>(Math.floor(packet.length / 255)).fill(255),
  packet.length % 255,
];

const oggPage = (packets: Uint8Array[], sequence: number, samples: number, flags: number) => {
  const lengths = packets.flatMap(lacing);
  const page = new Uint8Array(27 + lengths.length + packets.reduce((total, packet) => total + packet.length, 0));
  const view = new DataView(page.buffer);
  page.set(new TextEncoder().encode('OggS'));
  page[5] = flags;
  view.setBigUint64(6, BigInt(samples), true);
  view.setUint32(14, 1, true); // the stream's number; the file has only this one
  view.setUint32(18, sequence, true);
  page[26] = lengths.length;
  page.set(lengths, 27);
  let at = 27 + lengths.length;
  for (const packet of packets) {
    page.set(packet, at);
    at += packet.length;
  }
  view.setUint32(22, checksum(page), true);
  return page;
};

/**
 * Moves a browser's Opus recording from WebM to Ogg (RFC 7845). The audio itself is not touched. Ogg is what Matrix
 * clients exchange voice messages in, and the only container Element X plays them from.
 */
export const webmToOgg = (webm: ArrayBuffer): Uint8Array<ArrayBuffer>[] => {
  const { head, packets } = readWebm(new Uint8Array(webm));
  if (!head || !packets.length) throw new Error('The recording holds no Opus audio');
  // The tags: no vendor name, no comments.
  const tags = new Uint8Array(16);
  tags.set(new TextEncoder().encode('OpusTags'));

  const pages = [oggPage([head], 0, 0, FIRST_PAGE), oggPage([tags], 1, 0, 0)];
  let samples = 0;
  let pageStart = 0;
  let pageLengths = 0;
  let page: Uint8Array[] = [];
  const endPage = (flags: number) => {
    pages.push(oggPage(page, pages.length, samples, flags));
    pageStart = samples;
    pageLengths = 0;
    page = [];
  };
  for (const packet of packets) {
    const lengths = lacing(packet).length;
    // A page a second keeps the file seekable. Safari's packets are so short that a page is full before that.
    if (page.length && (samples - pageStart >= SAMPLE_RATE || pageLengths + lengths > MAX_LENGTHS)) endPage(0);
    page.push(packet);
    pageLengths += lengths;
    samples += samplesIn(packet);
  }
  endPage(LAST_PAGE);
  return pages;
};
