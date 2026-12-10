import { type ApolloError, useApolloClient } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  SpacePageDocument,
  SpaceViewerStandingDocument,
  useRespondToMembershipRequestMutation,
  V2PendingMembershipsDocument,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { RequestState, type V2PendingMembershipsQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { Button } from '@/crd/primitives/button';
import type { PendingMembershipRequest } from '@/domain/community/pendingMembership/PendingMemberships';
import { spacePageVariables } from '@/domain/space/hooks/useSpacePage';

export function WithdrawApplicationConnector({
  application,
  onWithdrawn,
  className,
}: {
  application: PendingMembershipRequest | undefined;
  onWithdrawn?: () => void;
  className?: string;
}) {
  const { t } = useTranslation('crd-dashboard');
  const { t: tCommon } = useTranslation();
  const notify = useNotification();
  const client = useApolloClient();
  const handleError = useApolloErrorHandler();
  const [open, setOpen] = useState(false);
  const [respond, { loading }] = useRespondToMembershipRequestMutation();

  if (
    application?.resource.entityType !== 'space' ||
    !application.availableEvents.some(event => event.toLowerCase() === 'cancel')
  ) {
    return null;
  }

  const withdraw = async () => {
    try {
      const { data } = await respond({
        variables: { id: application.id, event: 'cancel' },
        update: (cache, { data }) => {
          if (data?.respondToRequest.request?.state !== RequestState.Cancelled) return;
          cache.updateQuery<V2PendingMembershipsQuery>(
            { query: V2PendingMembershipsDocument },
            previous =>
              previous && {
                viewer: {
                  ...previous.viewer,
                  pendingApplications: previous.viewer.pendingApplications.filter(
                    request => request.id !== application.id
                  ),
                },
              }
          );
        },
      });
      if (data?.respondToRequest.request?.state !== RequestState.Cancelled) {
        notify(tCommon('apollo.errors.UNSPECIFIED'), 'error');
        return;
      }
    } catch (error) {
      handleError(error as ApolloError);
      return;
    }
    setOpen(false);
    onWithdrawn?.();
    const space = application.resource.id;
    void Promise.all([
      client.query({
        query: SpacePageDocument,
        variables: spacePageVariables(space, ['space']),
        fetchPolicy: 'network-only',
      }),
      client.refetchQueries({
        include: [SpaceViewerStandingDocument],
        onQueryUpdated: query => query.variables?.space === space && query.refetch(),
      }),
    ]).catch((error: ApolloError) => handleError(error));
  };

  return (
    <>
      <Button type="button" variant="outline" size="sm" className={className} onClick={() => setOpen(true)}>
        {t('pendingMemberships.withdraw.action')}
      </Button>
      <ConfirmationDialog
        open={open}
        onOpenChange={next => {
          if (!loading) setOpen(next);
        }}
        variant="destructive"
        title={t('pendingMemberships.withdraw.action')}
        description={t('pendingMemberships.withdraw.description')}
        confirmLabel={t('pendingMemberships.withdraw.confirm')}
        loading={loading}
        onConfirm={event => {
          event.preventDefault();
          void withdraw();
        }}
      />
    </>
  );
}
