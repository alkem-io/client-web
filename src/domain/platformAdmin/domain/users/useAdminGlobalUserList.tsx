import type { ApolloError } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useNativeAdminAccountPlansQuery,
  useNativeAdminAssignAccountPlanMutation,
  useNativeAdminParkUserMutation,
  useNativeAdminRevokeAccountPlanMutation,
  useNativeAdminUsersQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { useLicensePlanAuthority } from '@/domain/platformAdmin/domain/licensing/useCanManageLicensePlans';
import type { SearchableListItem } from '@/domain/shared/components/SearchableList/SearchableListTypes';
import { buildSettingsUrl } from '@/main/routing/urlBuilders';
import type { ContributorLicensePlan } from '../../types/ContributorLicensePlan';

type Provided = {
  loading: boolean;
  deleting: boolean;
  error?: ApolloError;
  userList: SearchableListItem[];
  onDelete: (item: SearchableListItem) => void;
  fetchMore: (itemsNumber?: number) => Promise<void>;
  hasMore: boolean | undefined;
  total: number | undefined;
  pageSize: number;
  firstPageSize: number;
  searchTerm: string;
  licensePlans: ContributorLicensePlan[];
  assignLicensePlan: (accountId: string, planId: string) => Promise<void>;
  revokeLicensePlan: (accountId: string, planId: string) => Promise<void>;
  onSearchTermChange: (filterTerm: string) => void;
};

const DEFAULT_PAGE_SIZE = 10;

type UseAdminGlobalUserListOptions = {
  skip?: boolean;
  pageSize?: number;
};

const useAdminGlobalUserList = ({
  skip = false,
  pageSize = DEFAULT_PAGE_SIZE,
}: UseAdminGlobalUserListOptions = {}): Provided => {
  const { t } = useTranslation();
  const notify = useNotification();

  const [searchTerm, setSearchTerm] = useState('');
  // Plan assignments are licence data: only a caller who may manage licence plans may read them.
  const { allowed: withPlans } = useLicensePlanAuthority();

  const {
    data,
    loading,
    error,
    fetchMore: fetchMoreRaw,
  } = useNativeAdminUsersQuery({
    variables: { first: pageSize, search: searchTerm || undefined, withPlans },
    fetchPolicy: 'cache-first',
    nextFetchPolicy: 'cache-first',
    notifyOnNetworkStatusChange: true,
    context: OWN_ERROR_HANDLING,
    skip,
  });

  const pageInfo = data?.actors.pageInfo;
  const hasMore = pageInfo?.hasNextPage ?? false;
  const total = data?.actors.totalCount ?? undefined;

  const fetchMore = async (itemsNumber = pageSize) => {
    if (!pageInfo?.endCursor || !hasMore || loading) {
      return;
    }

    await fetchMoreRaw({
      variables: { first: itemsNumber, after: pageInfo.endCursor },
      updateQuery: (previous, { fetchMoreResult }) => ({
        actors: {
          ...fetchMoreResult.actors,
          edges: [...previous.actors.edges, ...fetchMoreResult.actors.edges],
        },
      }),
    }).catch(() => notify(t('apollo.errors.userMessages.operations.notAvailableYet'), 'error'));
  };

  const users = (data?.actors.edges ?? []).flatMap(({ node }) => (node.__typename === 'User' ? [node] : []));
  const userList = users.map<SearchableListItem>(({ id, about, email, url, account }) => ({
    id,
    email: email ?? undefined,
    accountId: account?.id,
    value: email ? `${about.displayName ?? ''} (${email})` : (about.displayName ?? ''),
    url: buildSettingsUrl(url ?? ''),
    activeLicensePlanIds: account?.planAssignments?.map(({ plan }) => plan.id),
  }));

  // Deleting parks the user in KEPT mode (FC-I3, S09-WAVE5-ACTOR-KEPT-EXPOSURE, as the organizations list): the id stays, the face reads "Deleted user".
  const [deleteUser, { loading: deleting }] = useNativeAdminParkUserMutation({
    refetchQueries: ['NativeAdminUsers'],
    awaitRefetchQueries: true,
    onCompleted: () => notify(t('pages.admin.users.notifications.user-removed'), 'success'),
  });

  const onDelete = (item: SearchableListItem) => {
    void deleteUser({ variables: { id: item.id } });
  };

  const mutationOptions = {
    refetchQueries: ['NativeAdminUsers'],
    awaitRefetchQueries: true,
    onCompleted: () => notify(t('pages.admin.generic.sections.account.licenseUpdated'), 'success'),
  };
  const [assignLicense] = useNativeAdminAssignAccountPlanMutation(mutationOptions);
  const [revokeLicense] = useNativeAdminRevokeAccountPlanMutation(mutationOptions);
  const assignLicensePlan = async (accountId: string, planId: string) => {
    await assignLicense({ variables: { target: accountId, plan: planId } });
  };

  const revokeLicensePlan = async (accountId: string, licensePlanId: string) => {
    const account = users.find(user => user.account?.id === accountId)?.account;
    const assignment = account?.planAssignments?.find(({ plan }) => plan.id === licensePlanId);
    if (assignment) {
      await revokeLicense({ variables: { id: assignment.id } });
    }
  };

  const plans = useNativeAdminAccountPlansQuery({ skip });
  const licensePlans = plans.data?.plans ?? [];

  return {
    userList,
    loading,
    deleting,
    error,
    onDelete,
    fetchMore,
    hasMore,
    total,
    pageSize,
    firstPageSize: pageSize,
    searchTerm,
    licensePlans,
    assignLicensePlan,
    revokeLicensePlan,
    onSearchTermChange: setSearchTerm,
  };
};

export default useAdminGlobalUserList;
