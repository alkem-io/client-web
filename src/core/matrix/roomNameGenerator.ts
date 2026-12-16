import i18n from 'i18next';
import type { RoomNameState } from 'matrix-js-sdk';

/** The namespace holding the texts of a computed room name; it must be loaded before the SDK names a room. */
export const ROOM_NAME_NAMESPACE = 'crd-chat';

const ns = ROOM_NAME_NAMESPACE;

/** The SDK's own rules for naming a room after its members, with the count including the current user. */
const memberNames = (names: string[], count: number): string => {
  const others = count - 1;
  if (names.length === 0) return i18n.t('roomName.empty', { ns });
  if (names.length === 1 && others <= 1) return names[0];
  if (names.length === 2 && others <= 2) return i18n.t('roomName.two', { ns, first: names[0], second: names[1] });
  return i18n.t('roomName.more', { ns, first: names[0], count: others > 1 ? others : 1 });
};

/**
 * Names a room in the display language where the SDK would compute an English name. A stored name is
 * returned as it is. Null leaves the name to the SDK: the texts are not available, or the state is unknown.
 */
export const roomNameGenerator = (_roomId: string, state: RoomNameState): string | null => {
  if ('name' in state) return state.name;
  // The texts themselves are looked up: i18next reports a namespace whose load failed as loaded.
  if (!i18n.exists('roomName.empty', { ns })) return null;
  if ('names' in state) {
    const names = memberNames(state.names, state.count);
    if (state.subtype === undefined) return names;
    return state.subtype === 'Inviting' ? i18n.t('roomName.inviting', { ns, names }) : null;
  }
  return state.oldName ? i18n.t('roomName.emptyWas', { ns, name: state.oldName }) : i18n.t('roomName.empty', { ns });
};
