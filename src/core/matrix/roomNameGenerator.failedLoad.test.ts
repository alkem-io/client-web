import { type RoomNameState, RoomNameType } from 'matrix-js-sdk';
import { describe, expect, it, vi } from 'vitest';
import { ROOM_NAME_NAMESPACE, roomNameGenerator } from './roomNameGenerator';

vi.mock('@/main/env', () => ({ env: {} }));
// The texts of a computed name fail to load, as when their chunk is gone after a deploy.
vi.mock('@/crd/i18n/chat/chat.en.json', () => {
  throw new Error('chunk load failed');
});

const name = (state: RoomNameState) => roomNameGenerator('!room:example.test', state);

describe('the computed name of a room whose texts failed to load', () => {
  it('leaves the name to the SDK instead of returning a translation key, and still returns a stored name', async () => {
    const i18n = (await import('@/core/i18n/config')).default;
    await i18n.loadNamespaces(ROOM_NAME_NAMESPACE);
    // i18next reports a namespace whose load failed as loaded, so that is not the test of its texts.
    expect(i18n.hasLoadedNamespace(ROOM_NAME_NAMESPACE)).toBe(true);
    expect(name({ type: RoomNameType.EmptyRoom })).toBeNull();
    expect(name({ type: RoomNameType.EmptyRoom, oldName: 'Budget 2027' })).toBeNull();
    expect(name({ type: RoomNameType.Generated, names: ['Ana', 'Boris'], count: 3 })).toBeNull();
    expect(name({ type: RoomNameType.Actual, name: 'Budget 2027' })).toBe('Budget 2027');
  });
});
