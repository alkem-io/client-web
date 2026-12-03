import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAdminUserEmailHistoryQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { AdminUserEmailHistoryQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { type EmailChangeOutcomeView, getEmailChangeOutcomeView } from './emailChangeOutcome';

const PAGE_SIZE = 10;

export type EmailChangeHistoryEntryView = {
  id: string;
  timestamp: Date;
  outcome: EmailChangeOutcomeView;
  initiatorName: string;
  oldEmail: string | undefined;
  newEmail: string | undefined;
  failureReason: string | undefined;
  reason: string | undefined;
  approver: string | undefined;
};

export type EmailChangeHistoryView = {
  entries: EmailChangeHistoryEntryView[];
  total: number;
  hasMore: boolean;
  loading: boolean;
  error?: unknown;
  onLoadMore: () => void;
};

const formatApprover = (
  approver: { name: string; role: string; organization?: string } | null | undefined
): string | undefined => {
  if (!approver) {
    return undefined;
  }
  const base = `${approver.name} (${approver.role})`;
  return approver.organization ? `${base} — ${approver.organization}` : base;
};

type NativeAudit = AdminUserEmailHistoryQuery['auditEntries']['edges'][number]['node'];
const record = (value: unknown) =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
const text = (value: unknown) => (typeof value === 'string' ? value : undefined);

function nativeEntry(entry: NativeAudit, unknownInitiator: string): EmailChangeHistoryEntryView {
  const payload = record(entry.payload);
  const approver = record(payload.approver);
  const name = text(approver.name);
  const role = text(approver.role);
  const raw = entry.outcome?.toUpperCase() ?? '';
  const outcome = getEmailChangeOutcomeView(
    raw === 'COMPLETED'
      ? 'COMMITTED'
      : raw === 'FAILED' && entry.action === 'session_invalidation'
        ? 'SESSION_INVALIDATION_FAILED'
        : raw
  );
  return {
    id: entry.id,
    timestamp: new Date(entry.createdAt),
    outcome,
    initiatorName: entry.initiator?.about?.displayName ?? unknownInitiator,
    oldEmail: text(payload.old_email),
    newEmail: text(payload.new_email),
    reason: text(payload.reason),
    approver: name && role ? formatApprover({ name, role, organization: text(approver.organization) }) : undefined,
    failureReason: text(payload.outcome_detail) ?? (raw === 'FAILED' ? text(payload.reason_detail) : undefined),
  };
}

const useUserEmailChangeHistory = (userId: string): EmailChangeHistoryView => {
  const { t } = useTranslation();
  const [pageError, setPageError] = useState<unknown>();
  const { data, error, loading, fetchMore } = useAdminUserEmailHistoryQuery({
    variables: { userId, first: PAGE_SIZE },
    fetchPolicy: 'cache-and-network',
    notifyOnNetworkStatusChange: true,
    context: OWN_ERROR_HANDLING,
  });

  const connection = data?.auditEntries;
  const pageInfo = connection?.pageInfo;
  const onLoadMore = () => {
    if (!pageInfo?.hasNextPage || !pageInfo.endCursor || loading) return;
    setPageError(undefined);
    void fetchMore({
      variables: { after: pageInfo.endCursor },
      updateQuery: (previous, { fetchMoreResult }) => ({
        auditEntries: {
          ...fetchMoreResult.auditEntries,
          edges: [...previous.auditEntries.edges, ...fetchMoreResult.auditEntries.edges],
        },
      }),
    }).catch(setPageError);
  };

  const unknownInitiator = t('pages.admin.users.emailChange.history.unknownInitiator');
  return {
    entries: connection?.edges.map(({ node }) => nativeEntry(node, unknownInitiator)) ?? [],
    total: connection?.totalCount ?? 0,
    hasMore: pageInfo?.hasNextPage ?? false,
    loading,
    error: error ?? pageError,
    onLoadMore,
  };
};

export default useUserEmailChangeHistory;
