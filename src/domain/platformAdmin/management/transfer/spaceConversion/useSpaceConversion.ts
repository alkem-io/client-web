import type { ApolloError } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SpaceLevel } from '@/core/apollo/generated/graphql-schema';
import {
  useNativeConfigurationQuery,
  useV2MoveSpaceMutation,
  useV2SpaceConversionLookupQuery,
  useV2SpaceConversionSiblingSubspacesQuery,
  useV2SpaceConversionUrlResolveQuery,
  useV2SpaceMoveTargetL0SpacesQuery,
  useV2SpaceMoveTargetL1SubspacesQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { ResolveState } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useApolloErrorHandler, useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import toFullUrl from '../toFullUrl';

const T_PREFIX = 'pages.admin.spaceConversion';
const levels = [SpaceLevel.L0, SpaceLevel.L1, SpaceLevel.L2];

const useSpaceConversion = () => {
  const { t } = useTranslation();
  const notify = useNotification();
  const handleError = useApolloErrorHandler();
  const serverErrorMessage = useServerErrorMessage();
  const [spaceUrl, setSpaceUrl] = useState('');
  const [mutationCompleted, setMutationCompleted] = useState(false);
  const [movedSpaceUrl, setMovedSpaceUrl] = useState<string>();
  const [selectedTargetL0Id, setSelectedTargetL0Id] = useState('');

  const { data: config, error: configError } = useNativeConfigurationQuery();
  const resolvedQuery = useV2SpaceConversionUrlResolveQuery({
    variables: { url: spaceUrl },
    skip: !spaceUrl,
    fetchPolicy: 'no-cache',
  });
  const resolved = resolvedQuery.data?.resolve;
  const node = resolved?.node;
  const subject =
    resolved?.state === ResolveState.Ok && !resolved.remainder.length && node && 'depth' in node ? node : undefined;
  const resolvedSpaceId = subject?.id;
  const resolvedLevel = levels[subject?.depth ?? -1];
  const levelZeroSpaceId =
    subject?.depth === 0
      ? subject.id
      : resolved?.ancestors.find(ancestor => 'depth' in ancestor && ancestor.depth === 0)?.id;
  const isL1 = resolvedLevel === SpaceLevel.L1;

  const lookup = useV2SpaceConversionLookupQuery({
    variables: { space: resolvedSpaceId ?? '', root: levelZeroSpaceId ?? '', withCounts: isL1 },
    skip: !resolvedSpaceId || !levelZeroSpaceId,
    fetchPolicy: 'network-only',
  });
  const siblings = useV2SpaceConversionSiblingSubspacesQuery({
    variables: { root: levelZeroSpaceId ?? '' },
    skip: !isL1 || !levelZeroSpaceId,
    fetchPolicy: 'network-only',
  });
  const targets = useV2SpaceMoveTargetL0SpacesQuery({ skip: !resolvedSpaceId, fetchPolicy: 'network-only' });
  const children = useV2SpaceMoveTargetL1SubspacesQuery({
    variables: { root: selectedTargetL0Id },
    skip: !selectedTargetL0Id,
    fetchPolicy: 'network-only',
  });
  const [move, { loading: mutationLoading }] = useV2MoveSpaceMutation({ context: OWN_ERROR_HANDLING });

  const root = lookup.data?.root;
  const host = root && 'host' in root ? root.host : undefined;
  const { memberUsers, leadUsers, memberOrganizations, leadOrganizations, virtualContributors } = lookup.data ?? {};
  const communityCounts =
    memberUsers?.totalCount != null &&
    leadUsers?.totalCount != null &&
    memberOrganizations?.totalCount != null &&
    leadOrganizations?.totalCount != null &&
    virtualContributors?.totalCount != null
      ? {
          memberUsers: memberUsers.totalCount,
          leadUsers: leadUsers.totalCount,
          memberOrganizations: memberOrganizations.totalCount,
          leadOrganizations: leadOrganizations.totalCount,
          virtualContributors: virtualContributors.totalCount,
        }
      : undefined;
  const loading = resolvedQuery.loading || lookup.loading;
  const readError =
    resolvedQuery.error ?? lookup.error ?? siblings.error ?? targets.error ?? children.error ?? configError;
  const error = loading
    ? undefined
    : readError
      ? serverErrorMessage(readError, readError.message)
      : resolved?.state === ResolveState.NotFound
        ? t(`${T_PREFIX}.urlNotFound`)
        : resolved?.state === ResolveState.Forbidden
          ? t(`${T_PREFIX}.urlForbidden`)
          : resolved && !resolvedSpaceId
            ? t(`${T_PREFIX}.urlNotSpace`)
            : undefined;

  const handleResolve = (url: string) => {
    setMutationCompleted(false);
    setMovedSpaceUrl(undefined);
    setSelectedTargetL0Id('');
    setSpaceUrl(toFullUrl(url));
  };

  const reparent = async (parent: string, autoInvite?: boolean, message?: string, account?: string) => {
    if (!resolvedSpaceId) return;
    const result = await move({ variables: { id: resolvedSpaceId, parent, account, autoInvite, message } });
    setMovedSpaceUrl(result.data?.moveSpace.url ?? undefined);
    notify(t(`${T_PREFIX}.successMessage`), 'success');
    setMutationCompleted(true);
  };

  const convert = async (parent?: string, account?: string) => {
    if (!parent) return;
    try {
      await reparent(parent, undefined, undefined, account);
    } catch (error) {
      handleError(error as ApolloError);
    }
  };

  return {
    space: mutationCompleted ? undefined : lookup.data?.node,
    resolvedLevel: mutationCompleted ? undefined : resolvedLevel,
    resolvedSpaceId: mutationCompleted ? undefined : resolvedSpaceId,
    levelZeroSpaceId: mutationCompleted ? undefined : levelZeroSpaceId,
    accountOwnerName: host?.about?.displayName,
    communityCounts,
    siblingSubspaces:
      siblings.data?.spaces.edges
        .map(({ node }) => node)
        .filter(node => node.id !== resolvedSpaceId)
        .map(node => ({ id: node.id, name: node.about.displayName ?? node.handle })) ?? [],
    siblingsLoading: siblings.loading,
    loading,
    mutationLoading,
    error,
    movedSpaceUrl,
    targetL0Spaces:
      targets.data?.spaces.edges.map(({ node }) => ({
        id: node.id,
        displayName: node.about.displayName ?? node.handle,
      })) ?? [],
    targetL0Loading: targets.loading,
    targetL0ExcludeIds: levelZeroSpaceId ? [levelZeroSpaceId] : [],
    targetL1Subspaces:
      children.data?.spaces.edges.map(({ node }) => ({
        id: node.id,
        displayName: node.about.displayName ?? node.handle,
      })) ?? [],
    targetL1Loading: children.loading,
    selectedTargetL0Id,
    setSelectedTargetL0Id,
    handleResolve,
    handlePromoteL1ToL0: () => convert(config?.config.platformId, host?.account?.id),
    handleDemoteL1ToL2: (parent: string) => convert(parent),
    handlePromoteL2ToL1: () => convert(levelZeroSpaceId),
    moveL1ToL0: reparent,
    moveL1ToL2: reparent,
    moveL2ToL1: reparent,
  };
};

export default useSpaceConversion;
