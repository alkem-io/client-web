import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useNativeAdminAccountPlansQuery,
  useNativeAdminAssignAccountPlanMutation,
  useNativeAdminOrganizationsQuery,
  useNativeAdminParkOrganizationMutation,
  useNativeAdminRevokeAccountPlanMutation,
  useNativeAdminVerifyOrganizationMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { ParkMode, VerificationState } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useNotification } from '@/core/ui/notifications/useNotification';
import type { SearchableListItem } from '@/domain/shared/components/SearchableList/SearchableListTypes';
import { buildSettingsUrl } from '@/main/routing/urlBuilders';

const PAGE_SIZE = 10;

export const usePlatformAdminOrganizationsList = () => {
  const [searchTerm, onSearchTermChange] = useState('');
  const { t } = useTranslation();
  const notify = useNotification();
  const unavailable = () => notify(t('apollo.errors.userMessages.operations.notAvailableYet'), 'error');
  const {
    data,
    loading,
    error,
    fetchMore: fetchMoreRaw,
  } = useNativeAdminOrganizationsQuery({
    variables: { first: PAGE_SIZE, search: searchTerm || undefined },
    notifyOnNetworkStatusChange: true,
    context: OWN_ERROR_HANDLING,
  });
  const pageInfo = data?.actors.pageInfo;
  const hasMore = pageInfo?.hasNextPage ?? false;
  const fetchMore = async (first = PAGE_SIZE) => {
    if (!pageInfo?.endCursor || !hasMore || loading) return;
    await fetchMoreRaw({
      variables: { first, after: pageInfo.endCursor },
      updateQuery: (previous, { fetchMoreResult }) => ({
        actors: { ...fetchMoreResult.actors, edges: [...previous.actors.edges, ...fetchMoreResult.actors.edges] },
      }),
    }).catch(unavailable);
  };

  const nodes = (data?.actors.edges ?? []).flatMap(({ node }) => (node.__typename === 'Organization' ? [node] : []));
  const organizations = nodes.map<SearchableListItem>(({ id, url, about, can, verification, account }) => ({
    id,
    value: about?.displayName ?? '',
    url: buildSettingsUrl(url ?? ''),
    verified: verification == null ? undefined : verification === VerificationState.Verified,
    accountId: account?.id,
    activeLicensePlanIds: account?.planAssignments.map(({ plan }) => plan.id),
    orgPrivileges: can.privileges,
    verificationPrivileges: can.privileges,
  }));
  const mutationOptions = { refetchQueries: ['NativeAdminOrganizations'], awaitRefetchQueries: true };
  const [park] = useNativeAdminParkOrganizationMutation({
    ...mutationOptions,
    onCompleted: () => notify(t('pages.admin.organization.notifications.organization-removed'), 'success'),
  });
  const [verify] = useNativeAdminVerifyOrganizationMutation({ ...mutationOptions, context: OWN_ERROR_HANDLING });
  const handleVerification = async (item: SearchableListItem) => {
    const state = nodes.find(({ id }) => id === item.id)?.verification;
    if (state == null) {
      unavailable();
      return;
    }
    try {
      if (state === VerificationState.NotVerified) {
        await verify({ variables: { id: item.id, event: 'verification_request' } });
      }
      await verify({
        variables: { id: item.id, event: state === VerificationState.Verified ? 'reset' : 'manually_verify' },
      });
    } catch {
      unavailable();
    }
  };

  const planOptions = {
    ...mutationOptions,
    onCompleted: () => notify(t('pages.admin.generic.sections.account.licenseUpdated'), 'success'),
  };
  const [assign] = useNativeAdminAssignAccountPlanMutation(planOptions);
  const [revoke] = useNativeAdminRevokeAccountPlanMutation(planOptions);
  const plans = useNativeAdminAccountPlansQuery({ context: OWN_ERROR_HANDLING });

  return {
    organizations,
    searchTerm,
    onSearchTermChange,
    onDelete: ({ id }: SearchableListItem, mode: ParkMode = ParkMode.Scrub) => park({ variables: { id, mode } }),
    handleVerification,
    licensePlans: plans.data?.plans ?? [],
    assignLicensePlan: (target: string, plan: string) => assign({ variables: { target, plan } }),
    revokeLicensePlan: async (accountId: string, planId: string) => {
      const assignment = nodes
        .find(({ account }) => account?.id === accountId)
        ?.account?.planAssignments.find(({ plan }) => plan.id === planId);
      if (assignment) await revoke({ variables: { id: assignment.id } });
    },
    loading,
    error,
    fetchMore,
    hasMore,
    total: data?.actors.totalCount ?? undefined,
    pageSize: PAGE_SIZE,
    firstPageSize: PAGE_SIZE,
  };
};

export default usePlatformAdminOrganizationsList;
