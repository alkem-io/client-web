import { useState } from 'react';
import { useV2LeaveMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import type { MembershipFilter } from '@/crd/components/contributor/settings/MembershipsSection.types';

export type OrgPendingLeave = {
  membershipId: string;
  /** Id of the space or subspace whose role set the organization leaves. */
  spaceId: string;
  displayName: string;
};

export type UseOrgMembershipTabDataResult = {
  search: string;
  filter: MembershipFilter;
  pendingLeave: OrgPendingLeave | null;
  /** True for the whole confirm sequence: the native leave and memberships refetch. */
  isLeaving: boolean;
  onSearchChange: (term: string) => void;
  onFilterChange: (filter: MembershipFilter) => void;
  onClearFilters: () => void;
  onRequestLeave: (row: OrgPendingLeave) => void;
  /** Resolves only once the organization has actually been removed; rejects on every other outcome. */
  onConfirmLeave: () => Promise<void>;
  onCancelLeave: () => void;
};

export const useOrgMembershipTabData = (
  organizationId: string | undefined,
  refetchMemberships?: () => Promise<unknown>
): UseOrgMembershipTabDataResult => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<MembershipFilter>('all');
  // The organization is captured with the request: the route reuses this
  // component across organizations, so a confirm must never pair one
  // organization's card with another's id.
  const [pending, setPending] = useState<{ leave: OrgPendingLeave; organizationId: string } | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);

  const [leave] = useV2LeaveMutation();

  const onSearchChange = (term: string) => setSearch(term);
  const onFilterChange = (next: MembershipFilter) => setFilter(next);
  const onClearFilters = () => {
    setSearch('');
    setFilter('all');
  };

  const onRequestLeave = (row: OrgPendingLeave) => {
    if (organizationId) setPending({ leave: row, organizationId });
  };
  const onCancelLeave = () => setPending(null);

  const onConfirmLeave = async () => {
    const leaving = pending;
    if (!leaving) {
      throw new Error('No membership selected to leave');
    }
    setIsLeaving(true);
    try {
      await leave({ variables: { resource: leaving.leave.spaceId, actor: leaving.organizationId } });
    } finally {
      // The leave's outcome is decided above: a failed refetch must neither
      // turn a completed leave into an error nor mask why the leave failed.
      await refetchMemberships?.().catch(() => undefined);
      // Clear only the dialog this confirm belongs to, never one opened since.
      setPending(current => (current === leaving ? null : current));
      setIsLeaving(false);
    }
  };

  return {
    search,
    filter,
    pendingLeave: pending?.leave ?? null,
    isLeaving,
    onSearchChange,
    onFilterChange,
    onClearFilters,
    onRequestLeave,
    onConfirmLeave,
    onCancelLeave,
  };
};

export default useOrgMembershipTabData;
