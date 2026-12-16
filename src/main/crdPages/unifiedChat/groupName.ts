import type { GroupNameIssue } from '@/crd/components/chat/types';

const minLength = 3;
const maxLength = 128;

/**
 * Says why the server would refuse a group name, or `undefined` when it would
 * accept it. After trimming, a name is either empty (the group then shows its
 * members' names) or 3 to 128 characters; a group with a photo must keep a name.
 */
export const groupNameIssue = (name: string, hasPhoto: boolean): GroupNameIssue | undefined => {
  // Counted in characters rather than UTF-16 units, the way the server counts them.
  const length = Array.from(name.trim()).length;
  if (length === 0) return hasPhoto ? 'photoNeedsName' : undefined;
  return length < minLength || length > maxLength ? 'length' : undefined;
};
