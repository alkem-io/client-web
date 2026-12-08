import { ApolloError } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useNativeCalloutTransferRouteQuery,
  useNativeTransferCalloutMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import {
  CalloutFormErrorCode,
  getCalloutFormErrorCode,
} from '@/domain/collaboration/callout-form/utils/calloutFormErrors';
import toFullUrl from '../toFullUrl';

const useTransferCallout = () => {
  const { t } = useTranslation();
  const notify = useNotification();
  const handleApolloError = useApolloErrorHandler();
  const [calloutUrl, setCalloutUrl] = useState('');
  const [spaceUrl, setSpaceUrl] = useState('');

  const source = useNativeCalloutTransferRouteQuery({
    variables: { url: calloutUrl, includeAncestors: true },
    skip: !calloutUrl,
    fetchPolicy: 'network-only',
  });
  const destination = useNativeCalloutTransferRouteQuery({
    variables: { url: spaceUrl },
    skip: !spaceUrl,
    fetchPolicy: 'network-only',
  });
  const [movePost, { loading: transferLoading }] = useNativeTransferCalloutMutation();

  const sourceRoute = source.loading || !calloutUrl ? undefined : source.data?.resolve;
  const destinationRoute = destination.loading || !spaceUrl ? undefined : destination.data?.resolve;
  // Resolve lists ancestors root first and stops before a hidden parent.
  const sourceParent = sourceRoute?.ancestors?.at(-1);
  const callout =
    sourceRoute?.state === 'OK' &&
    sourceRoute.remainder.length === 0 &&
    sourceRoute.node?.entityType === 'post' &&
    sourceParent &&
    sourceParent.entityType !== 'post'
      ? sourceRoute.node
      : undefined;
  const space =
    destinationRoute?.state === 'OK' &&
    destinationRoute.remainder.length === 0 &&
    destinationRoute.node?.entityType === 'space'
      ? destinationRoute.node
      : undefined;
  const calloutError =
    sourceRoute && !callout
      ? sourceRoute.state === 'OK'
        ? ('pages.admin.transferCallout.urlNotCallout' as const)
        : ('pages.admin.transferCallout.urlNotFound' as const)
      : undefined;
  const spaceError =
    destinationRoute && !space
      ? destinationRoute.state === 'OK'
        ? ('pages.admin.transferCallout.urlNotSpace' as const)
        : ('pages.admin.transferCallout.urlNotFound' as const)
      : undefined;

  const handleTransfer = async () => {
    if (!callout || !space) return;
    try {
      const { data } = await movePost({
        variables: { id: callout.id, parent: space.id },
        context: OWN_ERROR_HANDLING,
      });
      // A caller can lose READ after a successful move. The result still exists (S07-L109-MOVE-RESULT-DISCLOSURE).
      if (!data?.movePost) throw new ApolloError({ errorMessage: 'Transfer failed' });
      setCalloutUrl('');
      setSpaceUrl('');
    } catch (error) {
      if (getCalloutFormErrorCode(error) === CalloutFormErrorCode.FORM_TRANSFER_NOT_ALLOWED) {
        notify(t('pages.admin.transferCallout.formNotAllowed'), 'error');
      } else if (error instanceof ApolloError) {
        handleApolloError(error);
      }
    }
  };

  return {
    callout,
    space,
    calloutLoading: source.loading,
    spaceLoading: destination.loading,
    transferLoading,
    calloutError,
    spaceError,
    handleCalloutSubmit: (url: string) => setCalloutUrl(toFullUrl(url)),
    handleSpaceSubmit: (url: string) => setSpaceUrl(toFullUrl(url)),
    handleTransfer,
  };
};

export default useTransferCallout;
