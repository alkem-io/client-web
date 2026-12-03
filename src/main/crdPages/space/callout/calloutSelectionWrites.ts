import { isEqual } from 'lodash-es';
import type { CalloutFormValues } from '@/main/crdPages/space/hooks/useCrdCalloutForm';

/**
 * A contributors or spaces post's changed selection as its native writes: a changed mode into updatePost settings
 * (schema post_kind contributors/spaces `selection.mode`; the server merges top-level settings keys into the stored
 * ones), changed items as the post's ordered `item` references (setReferences, entity_reference.role 'item',
 * applicable to post, write UPDATE). The items are sent only when they changed: the editor holds only the items it
 * may read, so a resend would drop the hidden ones.
 */
export const calloutSelectionWrites = (postId: string, values: CalloutFormValues, initial: CalloutFormValues) => {
  const chip = values.framingChip;
  if ((chip !== 'contributors' && chip !== 'spaces') || chip !== initial.framingChip) return undefined;
  const itemsChanged = !isEqual(values.selectedIds, initial.selectedIds);
  if (values.selectionMode === initial.selectionMode && !itemsChanged) return undefined;
  return {
    settings: { selection: { mode: values.selectionMode } },
    references: itemsChanged ? { owner: postId, role: 'item', targets: values.selectedIds } : undefined,
  };
};
