import type { MatrixEvent } from 'matrix-js-sdk';

/**
 * What each edit edits, kept from when it arrives: the SDK empties an event as soon as it is redacted, on a
 * first sync too, and an edit that no longer names its message reads as a deleted message.
 */
const editRelations = new WeakMap<MatrixEvent, unknown>();

export const rememberEdit = (event: MatrixEvent): void => {
  const relation = event.getOriginalContent()['m.relates_to'];
  if (relation?.rel_type === 'm.replace') editRelations.set(event, relation);
};

/** The event's own content, an edit's relation included once it is removed. */
export const contentOf = (event: MatrixEvent): Record<string, unknown> => {
  const relation = editRelations.get(event);
  return { ...(relation ? { 'm.relates_to': relation } : {}), ...event.getOriginalContent() };
};
