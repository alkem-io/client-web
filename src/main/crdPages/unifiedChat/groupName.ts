import type { GroupNameIssue } from '@/crd/components/chat/types';

const minLength = 3;
const maxLength = 128;

/**
 * Says why the server would refuse a group name, or `undefined` when it would
 * accept it. After trimming, a name is either empty (the group then shows its
 * members' names) or 3 to 128 characters.
 */
export const groupNameIssue = (name: string): GroupNameIssue | undefined => {
  // Counted in characters rather than UTF-16 units, the way the server counts them.
  const length = Array.from(name.trim()).length;
  return length !== 0 && (length < minLength || length > maxLength) ? 'length' : undefined;
};
