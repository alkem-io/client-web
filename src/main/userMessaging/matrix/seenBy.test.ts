import { describe, expect, it } from 'vitest';
import { projectMessages, type RawEvent } from './matrixEvents';
import { seenByOf } from './seenBy';

const HS = 'hs.test';
const me = `@me:${HS}`;
const anna = `@anna:${HS}`;
const bob = `@bob:${HS}`;

// The server orders events in the order the tests make them.
let clock = 0;
const event = (eventId: string, sender: string, type: string, content: Record<string, unknown>): RawEvent => ({
  eventId,
  sender,
  type,
  content,
  timestamp: ++clock,
});
const text = (eventId: string, sender: string) =>
  event(eventId, sender, 'm.room.message', { msgtype: 'm.text', body: eventId });
const reaction = (eventId: string, sender: string, target: string) =>
  event(eventId, sender, 'm.reaction', { 'm.relates_to': { rel_type: 'm.annotation', event_id: target, key: '👍' } });
const edit = (eventId: string, sender: string, target: string) =>
  event(eventId, sender, 'm.room.message', {
    'm.new_content': { body: 'edited' },
    'm.relates_to': { rel_type: 'm.replace', event_id: target },
  });

const seenBy = (events: RawEvent[], receipts: Record<string, string | null>, options = {}) =>
  seenByOf(events, projectMessages(events, HS, options), me, new Map(Object.entries(receipts)));

describe('seenByOf', () => {
  it("does not show a message being sent as seen when this device's clock is behind", () => {
    const read = text('$1', me);
    const theirs = text('$2', anna);
    // Still on its way: it carries this device's time, which is behind the server's and so before Anna's message.
    const sending: RawEvent = {
      ...text('~local', me),
      timestamp: theirs.timestamp - 0.5,
      pending: true,
      unsynced: true,
    };
    expect(seenBy([read, theirs, sending], { [anna]: '$2' })).toEqual({ messageId: '$1', readerIds: [anna] });
  });

  it('names the newest own message read, not a newer one that is unread', () => {
    const events = [text('$1', me), text('$2', me), text('$3', me)];
    expect(seenBy(events, { [anna]: '$2' })).toEqual({ messageId: '$2', readerIds: [anna] });
    expect(seenBy(events, { [anna]: '$3' })).toEqual({ messageId: '$3', readerIds: [anna] });
  });

  it('names only the members who read that message', () => {
    const events = [text('$1', me), text('$2', me)];
    expect(seenBy(events, { [anna]: '$2', [bob]: '$1' })).toEqual({ messageId: '$2', readerIds: [anna] });
    expect(seenBy(events, { [anna]: '$2', [bob]: '$2' })).toEqual({ messageId: '$2', readerIds: [anna, bob] });
  });

  it.each([
    ['a later message', text('$later', bob)],
    ['a reaction', reaction('$later', bob, '$1')],
    ['an edit', edit('$later', me, '$1')],
  ])('counts a receipt that points at %s', (_name, later) => {
    expect(seenBy([{ ...text('$1', me), timestamp: 0 }, later], { [anna]: '$later' })).toEqual({
      messageId: '$1',
      readerIds: [anna],
    });
  });

  it("counts a member's own later event, though their receipt is older, missing or not loaded", () => {
    const events = [text('$0', anna), text('$1', me), reaction('$2', anna, '$1'), text('$3', me)];
    for (const receipt of ['$0', null, '$unloaded']) {
      expect(seenBy(events, { [anna]: receipt })).toEqual({ messageId: '$1', readerIds: [anna] });
    }
  });

  it('goes by the order of the server when an own message was loaded before an older one', () => {
    const older = text('$older', bob);
    const events = [text('$mine', me), older];
    expect(seenBy(events, { [bob]: '$older' })).toBeUndefined();
    expect(seenBy(events, { [bob]: '$mine' })).toEqual({ messageId: '$mine', readerIds: [bob] });

    const fromAnotherDevice = text('$1', me);
    expect(seenBy([text('$2', me), fromAnotherDevice], { [bob]: '$2' })?.messageId).toBe('$2');
  });

  it("does not count a member's later call event, but counts their receipt for one", () => {
    const events = [text('$1', me), event('$leave', bob, 'org.matrix.msc3401.call.member', {})];
    expect(seenBy(events, { [bob]: null })).toBeUndefined();
    expect(seenBy(events, { [bob]: '$leave' })).toEqual({ messageId: '$1', readerIds: [bob] });
  });

  it('tells nothing from a receipt that is missing, not loaded or before every own message', () => {
    const events = [text('$0', bob), text('$1', me)];
    expect(seenBy(events, { [anna]: null })).toBeUndefined();
    expect(seenBy(events, { [anna]: '$unloaded' })).toBeUndefined();
    expect(seenBy(events, { [anna]: '$0' })).toBeUndefined();
  });

  it('never counts the current user, nor names a message someone else sent', () => {
    expect(seenBy([text('$1', me)], { [me]: '$1' })).toBeUndefined();
    expect(seenBy([text('$1', bob)], { [anna]: '$1' })).toBeUndefined();
  });

  it('passes over a deleted message and a call', () => {
    const events = [
      text('$1', me),
      text('$deleted', me),
      event('$redaction', me, 'm.room.redaction', { redacts: '$deleted' }),
      event('$ring', me, 'org.matrix.msc4075.rtc.notification', { notification_type: 'ring', lifetime: 1 }),
    ];
    expect(seenBy(events, { [anna]: '$ring' }, { withCalls: true })).toEqual({ messageId: '$1', readerIds: [anna] });
  });
});
