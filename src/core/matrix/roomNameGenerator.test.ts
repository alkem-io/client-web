import { type RoomNameState, RoomNameType } from 'matrix-js-sdk';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ROOM_NAME_NAMESPACE, roomNameGenerator } from './roomNameGenerator';

vi.mock('@/main/env', () => ({ env: {} }));

const name = (state: RoomNameState) => roomNameGenerator('!room:example.test', state);
/** A room named after its members; the count includes the current user, as the SDK supplies it. */
const members = (names: string[], count: number, subtype?: 'Inviting'): RoomNameState => ({
  type: RoomNameType.Generated,
  names,
  count,
  subtype,
});
const empty = (oldName?: string): RoomNameState => ({ type: RoomNameType.EmptyRoom, oldName });

describe('the computed name of a room', () => {
  let i18n: typeof import('i18next').default;

  beforeAll(async () => {
    i18n = (await import('@/core/i18n/config')).default;
  });

  it('leaves the name to the SDK until its texts are loaded, and still returns a stored name', async () => {
    expect(i18n.hasLoadedNamespace(ROOM_NAME_NAMESPACE)).toBe(false);
    expect(name(members(['Ana', 'Boris'], 3))).toBeNull();
    expect(name(empty())).toBeNull();
    expect(name({ type: RoomNameType.Actual, name: 'Budget 2027' })).toBe('Budget 2027');
    await i18n.loadNamespaces(ROOM_NAME_NAMESPACE);
    expect(name(members(['Ana', 'Boris'], 3))).toBe('Ana and Boris');
  });

  describe.each([
    {
      lng: 'en',
      two: 'Ana and Boris',
      oneOther: 'Ana and 1 other',
      others: 'Ana and 4 others',
      inviting: 'Inviting Ana and Boris',
      empty: 'Empty chat',
      emptyWas: 'Empty chat (was Budget 2027)',
    },
    {
      lng: 'nl',
      two: 'Ana en Boris',
      oneOther: 'Ana en 1 andere',
      others: 'Ana en 4 anderen',
      inviting: 'Ana en Boris uitnodigen',
      empty: 'Lege chat',
      emptyWas: 'Lege chat (was Budget 2027)',
    },
    {
      lng: 'de',
      two: 'Ana und Boris',
      oneOther: 'Ana und 1 weitere Person',
      others: 'Ana und 4 weitere Personen',
      inviting: 'Einladung an Ana und Boris',
      empty: 'Leerer Chat',
      emptyWas: 'Leerer Chat (zuvor Budget 2027)',
    },
  ])('in $lng', expected => {
    beforeAll(async () => {
      await i18n.loadNamespaces(ROOM_NAME_NAMESPACE);
      await i18n.changeLanguage(expected.lng);
    });

    it('returns a stored name unchanged', () => {
      expect(name({ type: RoomNameType.Actual, name: 'Ana and 4 others' })).toBe('Ana and 4 others');
    });

    it('names a room of two after the other member alone', () => {
      expect(name(members(['Ana'], 2))).toBe('Ana');
    });

    it('joins the two other members', () => {
      expect(name(members(['Ana', 'Boris'], 3))).toBe(expected.two);
    });

    it('counts the members as the SDK does, in the singular and in the plural', () => {
      expect(name(members(['Ana', 'Boris', 'Chloe'], 2))).toBe(expected.oneOther);
      expect(name(members(['Ana'], 3))).toBe(expected.others.replace('4', '2'));
      expect(name(members(['Ana', 'Boris', 'Chloe'], 5))).toBe(expected.others);
    });

    it('names a room that holds only invitations', () => {
      expect(name(members(['Ana', 'Boris'], 3, 'Inviting'))).toBe(expected.inviting);
    });

    it('names a room nobody else is in, with and without its previous name', () => {
      expect(name(empty())).toBe(expected.empty);
      expect(name(members([], 1))).toBe(expected.empty);
      expect(name(empty('Budget 2027'))).toBe(expected.emptyWas);
    });
  });

  it('leaves a kind of computed name it does not know to the SDK', () => {
    const unknown = { ...members(['Ana', 'Boris'], 3), subtype: 'Knocking' } as unknown as RoomNameState;
    expect(name(unknown)).toBeNull();
  });
});
