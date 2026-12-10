import { type ApolloError, useApolloClient, useFragment } from '@apollo/client';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  SpacePageDocument,
  useJoinSpaceMutation,
  useSpaceJoinPreviewLazyQuery,
  useSpaceViewerStandingQuery,
  useV2PendingMembershipsQuery,
  V2PendingMembershipRequestFragmentDoc,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { MembershipStatus, RequestState } from '@/core/apollo/generated-v2/graphql-schema';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useReportedQueryError } from '@/core/apollo/hooks/useReportedQueryError';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import useNavigate from '@/core/routing/useNavigate';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { ApplicationSubmittedDialog } from '@/crd/components/community/ApplicationSubmittedDialog';
import { PreApplicationDialog } from '@/crd/components/community/PreApplicationDialog';
import { PreJoinParentDialog } from '@/crd/components/community/PreJoinParentDialog';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import type { SpaceAboutApplyButtonProps } from '@/crd/components/space/SpaceAboutApplyButton';
import { pageSpace, shellSpaceLevel } from '@/domain/space/context/spacePageShellMapper';
import { spacePageVariables, useSpacePageData } from '@/domain/space/hooks/useSpacePage';
import { buildLoginUrl } from '@/main/routing/urlBuilders';
import { useNativeRouteSpace } from '@/main/routing/urlResolver/native/useNativeRouteSpace';
import { ApplyDialogConnector } from './about/ApplyDialogConnector';
import { InvitationDetailConnector } from './about/InvitationDetailConnector';
import { WithdrawApplicationConnector } from './about/WithdrawApplicationConnector';

export type UseSpaceApplyFlowParams = {
  spaceId: string;
  spaceProfileUrl: string;
  communityName: string;
  parentSpaceId?: string;
  /**
   * Post-successful-join callback. When omitted (banner/dashboard button) the
   * default navigates into the space. When the button lives inside the About
   * dialog, pass the dialog's `onClose` so joining closes it via the normal
   * Radix close path — otherwise the default route-change navigate yanks the
   * still-open modal and leaves `pointer-events:none` stuck on the page.
   */
  onJoined?: () => void;
  /**
   * When true the underlying membership/application queries are not issued —
   * used by the sidebar connector to preserve fetch parity when the
   * `applicationButton` widget is not part of the active tab's configuration.
   */
  skip?: boolean;
};

export type UseSpaceApplyFlowResult = {
  loading: boolean;
  isMember: boolean;
  buttonProps: Omit<SpaceAboutApplyButtonProps, 'className'>;
  dialogs: ReactNode;
};

export function useSpaceApplyFlow({
  spaceId,
  spaceProfileUrl,
  communityName,
  parentSpaceId,
  onJoined,
  skip,
}: UseSpaceApplyFlowParams): UseSpaceApplyFlowResult {
  const navigate = useNavigate();
  const client = useApolloClient();
  const { t } = useTranslation();
  const notify = useNotification();
  const handleError = useApolloErrorHandler();
  const { data: foundation, loading: loadingViewer } = useNativeFoundation();
  const viewer = foundation?.viewer;
  const actor = viewer?.actor?.id;
  const [joinSpace, { loading: joining }] = useJoinSpaceMutation();
  const [readJoinPreview, { loading: previewing }] = useSpaceJoinPreviewLazyQuery({ fetchPolicy: 'no-cache' });
  const [joinPreview, setJoinPreview] = useState<{ spaceId: string; spaces: { displayName: string; url: string }[] }>();

  const [isApplyDialogOpen, setIsApplyDialogOpen] = useState(false);
  const [isInvitationDialogOpen, setIsInvitationDialogOpen] = useState(false);
  const [isPreAppDialogOpen, setIsPreAppDialogOpen] = useState(false);
  const [isPreJoinDialogOpen, setIsPreJoinDialogOpen] = useState(false);
  const [isSubmittedDialogOpen, setIsSubmittedDialogOpen] = useState(false);
  // Reflect the successful application while SpacePage refreshes the pending state.
  const [appliedHere, setAppliedHere] = useState<{ spaceId: string; actor: string | undefined; requestId: string }>();
  const requestId = appliedHere?.spaceId === spaceId && appliedHere.actor === actor ? appliedHere.requestId : undefined;
  const { data: submitted } = useFragment<{ state?: RequestState | null }>({
    fragment: V2PendingMembershipRequestFragmentDoc,
    fragmentName: 'V2PendingMembershipRequest',
    from: requestId ? { __typename: 'MembershipRequest', id: requestId } : null,
  });

  const space = pageSpace(useSpacePageData(skip ? undefined : spaceId, 'space')?.node, spaceId);
  const parent = space?.parent;
  const parentFace = useNativeRouteSpace().ancestors.find(ancestor => ancestor.id === (parent?.id ?? parentSpaceId));
  // no-cache: the cache would answer node(id) from the page's own Space, whose membership is the one missing.
  const {
    data: standing,
    loading: loadingStanding,
    error: standingError,
  } = useSpaceViewerStandingQuery({
    variables: { space: spaceId },
    skip: skip || !actor || !space || !!space.membership,
    fetchPolicy: 'no-cache',
  });
  useReportedQueryError(standingError);
  const standingNode = standing?.node;
  const status =
    space?.membership?.status ??
    (standingNode && 'membership' in standingNode ? standingNode.membership?.status : undefined);
  // The submit and withdrawal mutations update the same request in the cache across all mounted panels.
  const justApplied = submitted.state === RequestState.New || submitted.state === RequestState.Approving;
  const isPending = justApplied || status === MembershipStatus.Applied;
  // The pending list supplies the request ID and the events admitted for this viewer.
  const {
    data: pending,
    loading: loadingPending,
    error: pendingError,
  } = useV2PendingMembershipsQuery({
    skip: skip || (status !== MembershipStatus.Invited && !isPending),
    // The header already holds this list: an invitation that arrived since it was read must still be found.
    fetchPolicy: 'cache-and-network',
  });
  useReportedQueryError(pendingError);
  const invitation = pending?.viewer.pendingInvitations.find(
    item => item.space?.id === spaceId && item.actor?.id === actor
  );
  const application = actor
    ? pending?.viewer.pendingApplications.find(
        item => item.resource.entityType === 'space' && item.resource.id === spaceId && item.actor?.id === actor
      )
    : undefined;
  const loadingInvitation = status === MembershipStatus.Invited && loadingPending;
  // For the detail dialog (legacy's UserPendingMemberships item).
  const userInvitation =
    space && invitation && status === MembershipStatus.Invited
      ? {
          id: invitation.id,
          userDisplayName: invitation.createdBy?.about?.displayName ?? '',
          spacePendingMembershipInfo: {
            id: space.id,
            level: shellSpaceLevel(space.depth),
            about: { profile: { displayName: space.about.displayName ?? '', url: space.url ?? '' } },
          },
          invitation: {
            id: invitation.id,
            createdBy: invitation.createdBy ?? undefined,
            welcomeMessage: invitation.message ?? undefined,
            createdDate: invitation.createdAt,
            state: invitation.state?.toLowerCase(),
          },
        }
      : undefined;
  const refreshSpace = () =>
    client
      .query({
        query: SpacePageDocument,
        variables: spacePageVariables(spaceId, ['space']),
        fetchPolicy: 'network-only',
      })
      .catch((error: ApolloError) => handleError(error));

  const handleJoin = async () => {
    if (!actor || !spaceId || joining) return false;
    try {
      await joinSpace({ variables: { actor, space: spaceId } });
    } catch (error) {
      handleError(error as ApolloError);
      return false;
    }
    await refreshSpace();
    if (onJoined) onJoined();
    else navigate(spaceProfileUrl);
    notify(t('components.application-button.dialogApplicationSuccessful.join.body'), 'success');
    return true;
  };

  const startJoin = async () => {
    if (!actor || !spaceId || previewing || joining) return;
    try {
      const { data } = await readJoinPreview({ variables: { id: spaceId } });
      const node = data?.node;
      if (!node || !('membership' in node) || !node.membership) {
        notify(t('components.application-button.joinPreviewUnavailable'), 'error');
        return;
      }
      const spaces = node.membership.wouldJoin;
      if (spaces.length > 1) setJoinPreview({ spaceId, spaces });
      else await handleJoin();
    } catch (error) {
      handleError(error as ApolloError);
    }
  };

  const joiningSpaces = joinPreview?.spaceId === spaceId ? joinPreview.spaces : [];
  // The invitation is awaited too, so that accepting never opens an empty dialog.
  const loading = loadingViewer || previewing || joining || loadingStanding || loadingInvitation || (!skip && !space);
  const applicationButtonProps = {
    isAuthenticated: viewer?.session.authenticated ?? false,
    isMember: status === MembershipStatus.Member,
    isParentMember: parent?.membership?.status === MembershipStatus.Member,
    applyUrl: space?.url ?? undefined,
    parentUrl: space?.parent?.url ?? undefined,
    parentCommunityName: parentFace?.about.displayName ?? '',
    parentCommunitySpaceLevel: parentFace && shellSpaceLevel(parentFace.depth),
    subspaceName: space?.about.displayName ?? '',
    userInvitation,
    canJoinCommunity: space?.can.join ?? false,
    // Not once the invitation is gone from the list (declined): the button would open nothing.
    canAcceptInvitation: status === MembershipStatus.Invited && (!!userInvitation || loadingInvitation),
    canApplyToCommunity: space?.can.apply ?? false,
    canJoinParentCommunity: parent?.can.join ?? false,
    canApplyToParentCommunity: parent?.can.apply ?? false,
    loading,
  };

  const isParentPending = parent?.membership?.status === MembershipStatus.Applied;

  const preAppDialogVariant = isParentPending ? 'dialog-parent-app-pending' : 'dialog-apply-parent';

  const parentCommunitySpaceLevel = applicationButtonProps.parentCommunitySpaceLevel as 'L0' | 'L1' | 'L2' | undefined;

  const buttonProps: Omit<SpaceAboutApplyButtonProps, 'className'> = {
    isAuthenticated: applicationButtonProps.isAuthenticated,
    isMember: applicationButtonProps.isMember,
    isParentMember: applicationButtonProps.isParentMember,
    isApplicationPending: isPending,
    withdrawApplication: application && (
      <WithdrawApplicationConnector key={application.id} application={application} className="mt-2 w-full" />
    ),
    userInvitation: applicationButtonProps.userInvitation,
    isParentApplicationPending: isParentPending,
    canJoinCommunity: applicationButtonProps.canJoinCommunity,
    canAcceptInvitation: applicationButtonProps.canAcceptInvitation,
    canApplyToCommunity: applicationButtonProps.canApplyToCommunity,
    canJoinParentCommunity: applicationButtonProps.canJoinParentCommunity,
    canApplyToParentCommunity: applicationButtonProps.canApplyToParentCommunity,
    loading,
    onLoginClick: () => navigate(buildLoginUrl(applicationButtonProps.applyUrl ?? spaceProfileUrl)),
    onApplyClick: () => setIsApplyDialogOpen(true),
    onJoinClick: () => void startJoin(),
    onAcceptInvitationClick: () => setIsInvitationDialogOpen(true),
    onApplyParentClick: () => setIsPreAppDialogOpen(true),
    onJoinParentClick: () => setIsPreJoinDialogOpen(true),
  };

  const dialogs = (
    <>
      <ApplyDialogConnector
        open={isApplyDialogOpen}
        onOpenChange={setIsApplyDialogOpen}
        spaceId={spaceId}
        actor={actor}
        canJoinCommunity={applicationButtonProps.canJoinCommunity}
        onJoin={handleJoin}
        onApplied={requestId => {
          if (requestId) setAppliedHere({ spaceId, actor, requestId });
          setIsSubmittedDialogOpen(true);
          void refreshSpace();
        }}
      />
      <ApplicationSubmittedDialog
        open={isSubmittedDialogOpen}
        onOpenChange={setIsSubmittedDialogOpen}
        communityName={communityName}
      />
      <InvitationDetailConnector
        open={isInvitationDialogOpen}
        onOpenChange={setIsInvitationDialogOpen}
        invitation={applicationButtonProps.userInvitation}
      />
      <PreApplicationDialog
        open={isPreAppDialogOpen}
        onOpenChange={setIsPreAppDialogOpen}
        dialogVariant={preAppDialogVariant}
        parentCommunitySpaceLevel={parentCommunitySpaceLevel}
        parentCommunityName={applicationButtonProps.parentCommunityName}
        subspaceName={applicationButtonProps.subspaceName}
        isParentApplicationPending={isParentPending}
        applyUrl={applicationButtonProps.applyUrl}
        parentApplyUrl={applicationButtonProps.parentUrl}
      />
      <ConfirmationDialog
        open={joiningSpaces.length > 1}
        onOpenChange={open => {
          if (!open) setJoinPreview(undefined);
        }}
        title={t('components.application-button.join')}
        description={t('components.application-button.joinSpacesPreview')}
        confirmLabel={t('components.application-button.join')}
        loading={joining}
        onConfirm={event => {
          event.preventDefault();
          void handleJoin().then(joined => {
            if (joined) setJoinPreview(undefined);
          });
        }}
      >
        <ul className="list-disc pl-5">
          {joiningSpaces.map(space => (
            <li key={space.url}>
              <a href={space.url} className="underline">
                {space.displayName}
              </a>
            </li>
          ))}
        </ul>
      </ConfirmationDialog>
      <PreJoinParentDialog
        open={isPreJoinDialogOpen}
        onOpenChange={setIsPreJoinDialogOpen}
        parentCommunityName={applicationButtonProps.parentCommunityName}
        parentCommunitySpaceLevel={parentCommunitySpaceLevel}
        subspaceName={applicationButtonProps.subspaceName}
        parentApplyUrl={applicationButtonProps.parentUrl}
      />
    </>
  );

  return {
    loading,
    isMember: applicationButtonProps.isMember,
    buttonProps,
    dialogs,
  };
}
