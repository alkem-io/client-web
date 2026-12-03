import { type ComponentProps, useEffect, useRef, useState } from 'react';
import { LicenseEntitlementType } from '@/core/apollo/generated/graphql-schema';
import {
  useDocumentSigningQuery,
  useRequestMemoSignatureMutation,
  useUserSecurityAuthenticationMethodsQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useAuthenticationContext } from '@/core/auth/authentication/hooks/useAuthenticationContext';
import type { DocumentSigningActionsProps } from '@/crd/components/memo/DocumentSigningActions';
import type { MemoSigningDialog } from '@/crd/components/memo/MemoSigningDialog';
import { signedCopies } from '@/domain/collaboration/memo/model/MemoModel';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { useSpace } from '@/domain/space/context/useSpace';
import type { MemoSignedCopiesDialogConnector } from '@/main/crdPages/memo/MemoSignedCopiesDialogConnector';
import { useMemoSigningFlow } from '@/main/crdPages/memo/useMemoSigningFlow';
import type { MemoSigningOrigin, SignedDocumentKind } from '@/main/ui/layout/memoSigningReturnStorage';

export const canStartMemoSigning = (
  canSign: boolean,
  entitlements: LicenseEntitlementType[],
  oidcProviders: readonly string[] | null | undefined,
  authenticationMethodsReady: boolean
) =>
  authenticationMethodsReady &&
  canSign &&
  entitlements.includes(LicenseEntitlementType.SpaceFlagMemoSigning) &&
  oidcProviders?.includes('cleverbase') === true;

type UseDocumentSigningOptions = {
  documentId: string | undefined;
  documentKind: SignedDocumentKind;
  open: boolean;
  /** The document's editor is ready for signing (a collaborative document is connected). */
  ready: boolean;
  requestDurability?: () => Promise<void>;
  signingOrigin?: Pick<MemoSigningOrigin, 'kind' | 'calloutId' | 'contributionId'>;
  refreshAfterSigningAttemptId?: string;
  dialogClassNames?: { overlayClassName?: string; contentClassName?: string };
};

/** A document's Sign action, its signed copies and their dialogs, as the memo dialog places them, for every document kind (FR-045). */
export function useDocumentSigning({
  documentId,
  documentKind,
  open,
  ready,
  requestDurability,
  signingOrigin,
  refreshAfterSigningAttemptId,
  dialogClassNames,
}: UseDocumentSigningOptions) {
  const subject = documentKind === 'memo' ? 'memo' : 'document';
  const { isAuthenticated } = useAuthenticationContext();
  const { loading: currentUserLoading, userModel } = useCurrentUserContext();
  const authenticationMethods = useUserSecurityAuthenticationMethodsQuery({ skip: !isAuthenticated || !open });
  const { entitlements } = useSpace();
  const served = useDocumentSigningQuery({
    variables: { id: documentId ?? '' },
    skip: !open || !documentId,
    fetchPolicy: 'cache-and-network',
  });
  const node = served.data?.node;
  const document = node && 'attestations' in node ? node : undefined;
  const [requestSignature] = useRequestMemoSignatureMutation();
  const [signingDialogOpen, setSigningDialogOpen] = useState(false);
  const [signedCopiesDialogOpen, setSignedCopiesDialogOpen] = useState(false);
  const refreshedAttemptId = useRef<string | undefined>(undefined);

  const signingFlow = useMemoSigningFlow({
    documentId: documentId ?? '',
    requestDurability,
    requestSignature: async subject => {
      // A failed signing step is shown as the signing dialog's error stage, which names the next step.
      const { data } = await requestSignature({ variables: { subject }, context: OWN_ERROR_HANDLING });
      if (!data) throw new Error('requestSignature returned no session');
      const session = data.requestSignature;
      return { attemptId: session.attestation.id, previewUrl: session.preview.url, redirectUrl: session.redirectUrl };
    },
    navigate: url => globalThis.location.assign(url),
    returnContext:
      userModel && signingOrigin && documentId
        ? { userId: userModel.id, documentId, documentKind, ...signingOrigin }
        : undefined,
  });

  const { refetch } = served;
  useEffect(() => {
    if (!refreshAfterSigningAttemptId || refreshedAttemptId.current === refreshAfterSigningAttemptId) return;
    refreshedAttemptId.current = refreshAfterSigningAttemptId;
    void refetch();
  }, [refreshAfterSigningAttemptId, refetch]);

  const actor = authenticationMethods.data?.viewer.actor;
  const oidcProviders = actor && 'oidcProviders' in actor ? actor.oidcProviders : undefined;
  const authenticationMethodsReady = isAuthenticated && !authenticationMethods.loading && !authenticationMethods.error;
  const hasSigningEntitlement = entitlements.includes(LicenseEntitlementType.SpaceFlagMemoSigning);
  const signingIdentityReady = !currentUserLoading && Boolean(userModel);
  const servedCanSign = document?.can.sign === true;
  const signingAvailableForActor =
    authenticationMethodsReady && servedCanSign && hasSigningEntitlement && signingIdentityReady;
  const hasLinkedCleverbase = oidcProviders?.includes('cleverbase') === true;
  const hasSigningAccess = canStartMemoSigning(servedCanSign, entitlements, oidcProviders, authenticationMethodsReady);
  const canSign = hasSigningAccess && signingIdentityReady;
  const signingIdentityLoading = hasSigningAccess && currentUserLoading;
  const showCleverbaseGuidance = signingAvailableForActor && !hasLinkedCleverbase && ready;
  const signedCopiesCount = signedCopies(document?.attestations ?? []).length;
  const closeSigningDialog = () => setSigningDialogOpen(false);

  // The consumer renders DocumentSigningActions in its header and the two dialogs beside its editor.
  const actions: DocumentSigningActionsProps = {
    subject,
    signedCopiesCount,
    onOpenSignedCopies: () => setSignedCopiesDialogOpen(true),
    showSign: canSign || signingIdentityLoading,
    signDisabled: !ready || !signingIdentityReady || signingFlow.stage === 'preparing',
    onSign: () => {
      setSigningDialogOpen(true);
      void signingFlow.prepare();
    },
    showCleverbaseGuidance,
  };
  const signingDialog: ComponentProps<typeof MemoSigningDialog> = {
    open: signingDialogOpen,
    onOpenChange: next => !next && closeSigningDialog(),
    overlayClassName: dialogClassNames?.overlayClassName,
    contentClassName: dialogClassNames?.contentClassName,
    subject,
    mode: 'signing',
    stage: signingFlow.stage,
    previewUrl: signingFlow.attempt?.previewUrl,
    onContinue: signingFlow.continueSigning,
    onClose: closeSigningDialog,
  };
  const signedCopiesDialog: ComponentProps<typeof MemoSignedCopiesDialogConnector> | undefined = documentId
    ? {
        open: signedCopiesDialogOpen,
        memoId: documentId,
        subject,
        onOpenChange: setSignedCopiesDialogOpen,
        overlayClassName: dialogClassNames?.overlayClassName,
        contentClassName: dialogClassNames?.contentClassName,
      }
    : undefined;

  return { actions, signingDialog, signedCopiesDialog };
}
