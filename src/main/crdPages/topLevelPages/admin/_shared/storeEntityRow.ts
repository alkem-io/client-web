import { SearchVisibility } from '@/core/apollo/generated/graphql-schema';
import type { AdminTableRow } from '@/crd/components/admin/AdminSearchableTable';

/**
 * Shared row shape for the store-listable admin sections (Innovation Packs,
 * Innovation Hubs, Virtual Contributors).
 */
export type AdminStoreEntityRow = AdminTableRow & {
  listedInStore: boolean | null;
  searchVisibility: 'public' | 'internal' | null;
  accountOwner: string;
  /** Per-row delete gate, read off the entity's `authorization.myPrivileges`.
   * `undefined` keeps the action (lists that carry no privileges). */
  canDelete?: boolean;
  /** Stored platform-promote flag; `null`/`undefined` when the viewer may not
   * read it or the section does not offer promotion. */
  promote?: boolean | null;
};

/** Maps the GraphQL `SearchVisibility` enum to the CRD chip variant. */
export const toSearchVisibility = (visibility: SearchVisibility): 'public' | 'internal' =>
  visibility === SearchVisibility.Public ? 'public' : 'internal';
