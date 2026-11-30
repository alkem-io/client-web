import { ApolloError } from '@apollo/client';
import { useTranslation } from 'react-i18next';
import { useJoinOrganizationMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { MembershipStatus } from '@/core/apollo/generated-v2/graphql-schema';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import { useNotification } from '@/core/ui/notifications/useNotification';
import type { AssociateActionKind } from '@/crd/components/organization/OrganizationAssociateAction';

type Eligibility = {
  isAuthenticated: boolean;
  status?: MembershipStatus | null;
  can?: { join: boolean; apply: boolean };
};

export function mapEligibilityToAction({ isAuthenticated, status, can }: Eligibility): AssociateActionKind {
  if (!isAuthenticated) return 'login';
  if (status === MembershipStatus.Member) return 'none';
  if (status === MembershipStatus.Invited) return 'respond';
  if (status === MembershipStatus.Applied) return 'pending-application';
  if (can?.join) return 'join';
  if (can?.apply) return 'apply';
  return can ? 'closed' : 'none';
}

export function useOrganizationAssociateAction({
  organization,
  onJoined,
  ...eligibility
}: Eligibility & { organization?: string; onJoined?: () => void }) {
  const { t } = useTranslation('crd-profilePages');
  const notify = useNotification();
  const serverErrorMessage = useServerErrorMessage();
  const { data } = useNativeFoundation();
  const actor = data?.viewer.actor?.id;
  const [join, { loading: joining }] = useJoinOrganizationMutation();

  const onJoin = async () => {
    if (!actor || !organization || joining) return;
    try {
      await join({ variables: { actor, organization } });
      onJoined?.();
    } catch (error) {
      const code = error instanceof ApolloError ? error.graphQLErrors[0]?.extensions?.code : undefined;
      notify(
        code === 'FORBIDDEN' || code === 'NOT_FOUND'
          ? t('orgProfile.associate.joinNotEligible')
          : serverErrorMessage(error, t('orgProfile.associate.joinError')),
        'error'
      );
    }
  };

  return { action: mapEligibilityToAction(eligibility), onJoin, joining, actor };
}
