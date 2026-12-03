import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  useCalloutResponseDocumentLazyQuery,
  useCompleteMemoSignatureMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { MemoSigningDialog, type MemoSigningStage, type SigningSubject } from '@/crd/components/memo/MemoSigningDialog';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { useMemoSignatureActions } from '@/main/crdPages/memo/useMemoSignatureActions';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';
import { useMemoSigningReturnContext } from './MemoSigningReturnContext';
import {
  type MemoSigningReturnRecord,
  takeMemoSigningReturnRecord,
  writeMemoSigningReturnRecord,
} from './memoSigningReturnStorage';

type ReturnCapture = {
  attemptId: string;
  routeKey: string;
  cleanedRoute?: string;
};

const getSigningAttemptId = (search: string) => new URLSearchParams(search).get('signingAttemptId');

/** The attestation's status as the signing dialog names it (legacy's signed is a valid attestation). */
const RETURN_STAGES: Record<string, MemoSigningStage> = {
  valid: 'signed',
  pending: 'pending',
  cancelled: 'cancelled',
  failed: 'failed',
  expired: 'expired',
};

const locationWithoutCapturedAttempt = (
  location: Pick<Location, 'pathname' | 'search' | 'hash'>,
  attemptId: string
) => {
  const search = new URLSearchParams(location.search);
  if (search.get('signingAttemptId') !== attemptId) return;

  search.delete('signingAttemptId');
  const query = search.toString();
  return {
    pathname: location.pathname,
    search: query ? `?${query}` : '',
    hash: location.hash,
  };
};

export function MemoSigningReturnDialogConnector() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    calloutId: resolvedCalloutId,
    providerPresent: urlResolverProviderPresent,
    resolutionComplete: urlResolutionComplete,
  } = useUrlResolver();
  const signatureActions = useMemoSignatureActions();
  const { loading: currentUserLoading, userModel } = useCurrentUserContext();
  const {
    restoreResolution,
    setRestoreIntent,
    setRestoreResolution,
    routeSettlement,
    setRouteSettlementRequest,
    setRouteSettlement,
  } = useMemoSigningReturnContext();
  const [capture, setCapture] = useState<ReturnCapture>();
  const [queryAttemptId, setQueryAttemptId] = useState<string>();
  const [returnRecord, setReturnRecord] = useState<MemoSigningReturnRecord>();
  const [returnSubject, setReturnSubject] = useState<SigningSubject>('memo');
  const [dismissedAttemptId, setDismissedAttemptId] = useState<string>();
  const [restoreExpectedAttemptId, setRestoreExpectedAttemptId] = useState<string>();
  const [restoreReadyAttemptId, setRestoreReadyAttemptId] = useState<string>();
  const storageReadForAttempt = useRef<string | undefined>(undefined);
  // The attempt a return names ends once, at its capture: the signer consented, and a later route change, return or remount drops only
  // this return's dialog and navigation, never the attempt's end (spec 027 FR-042).
  const endedAttempt = useRef<string | undefined>(undefined);
  const followedAttempt = useRef<string | undefined>(undefined);
  // Each captured return has its own token and only the latest one may complete or navigate: leaving its route, a later return and the end
  // of this layout each take a new one, so an earlier post lookup that resolves afterwards is ignored.
  const returnToken = useRef(0);
  const [completeSignature, returnAttempt] = useCompleteMemoSignatureMutation();
  const [readPost] = useCalloutResponseDocumentLazyQuery({ fetchPolicy: 'network-only' });

  const routeKey = `${location.key}:${location.pathname}${location.search}${location.hash}`;

  useEffect(() => {
    const attemptId = getSigningAttemptId(location.search);
    if (attemptId) {
      if (capture?.attemptId === attemptId) return;
      const liveRoute = `${globalThis.location.pathname}${globalThis.location.search}${globalThis.location.hash}`;
      const renderedRoute = `${location.pathname}${location.search}${location.hash}`;
      if (liveRoute !== renderedRoute || getSigningAttemptId(globalThis.location.search) !== attemptId) return;
      const cleanedLocation = locationWithoutCapturedAttempt(location, attemptId);
      if (!cleanedLocation) return;
      setRestoreIntent(current => (current?.attemptId !== attemptId ? undefined : current));
      setRestoreResolution(current => (current?.attemptId !== attemptId ? undefined : current));
      setRouteSettlement(undefined);
      setRouteSettlementRequest({ attemptId });
      returnToken.current += 1; // a new return
      setCapture({
        attemptId,
        routeKey,
        cleanedRoute: `${cleanedLocation.pathname}${cleanedLocation.search}${cleanedLocation.hash}`,
      });
      setQueryAttemptId(undefined);
      setReturnRecord(undefined);
      setDismissedAttemptId(undefined);
      setRestoreExpectedAttemptId(undefined);
      setRestoreReadyAttemptId(undefined);
      storageReadForAttempt.current = undefined;
      if (endedAttempt.current !== attemptId) {
        endedAttempt.current = attemptId;
        void completeSignature({ variables: { attestation: attemptId } }).catch(() => undefined); // the dialog shows the error
      }
      navigate(cleanedLocation, { replace: true, state: location.state });
      return;
    }

    if (capture?.cleanedRoute && capture.cleanedRoute === `${location.pathname}${location.search}${location.hash}`) {
      if (capture.routeKey !== routeKey) {
        setCapture({ ...capture, routeKey, cleanedRoute: undefined });
      }
      return;
    }

    if (capture && capture.routeKey !== routeKey) {
      setRestoreIntent(current => (current?.attemptId === capture.attemptId ? undefined : current));
      setRestoreResolution(current => (current?.attemptId === capture.attemptId ? undefined : current));
      setRouteSettlement(current => (current?.attemptId === capture.attemptId ? undefined : current));
      setRouteSettlementRequest(current => (current?.attemptId === capture.attemptId ? undefined : current));
      returnToken.current += 1; // the return's route is left
      setCapture(undefined);
      setQueryAttemptId(undefined);
      setReturnRecord(undefined);
      setRestoreExpectedAttemptId(undefined);
      setRestoreReadyAttemptId(undefined);
    }
  }, [
    capture,
    completeSignature,
    location.search,
    location.hash,
    location.pathname,
    location.state,
    navigate,
    routeKey,
    setRestoreIntent,
    setRestoreResolution,
    setRouteSettlement,
    setRouteSettlementRequest,
  ]);

  useEffect(
    () => () => {
      returnToken.current += 1; // this layout is gone
    },
    []
  );

  useEffect(() => {
    if (
      !capture ||
      (urlResolverProviderPresent && (!urlResolutionComplete || resolvedCalloutId)) ||
      routeSettlement?.attemptId === capture.attemptId
    ) {
      return;
    }
    setRouteSettlement({ attemptId: capture.attemptId });
  }, [
    capture,
    resolvedCalloutId,
    routeSettlement,
    setRouteSettlement,
    urlResolutionComplete,
    urlResolverProviderPresent,
  ]);

  useEffect(() => {
    if (
      !capture ||
      currentUserLoading ||
      !userModel ||
      routeSettlement?.attemptId !== capture.attemptId ||
      storageReadForAttempt.current === capture.attemptId ||
      (getSigningAttemptId(location.search) ?? capture.attemptId) !== capture.attemptId // a later return is being captured
    ) {
      return;
    }

    storageReadForAttempt.current = capture.attemptId;
    const { attemptId } = capture;
    const stored = takeMemoSigningReturnRecord(attemptId);
    const record = stored?.userId === userModel.id ? stored : undefined;
    const complete = () => {
      // the attempt's end was requested at its capture; this shows its answer
      setReturnRecord(record);
      setReturnSubject(stored && stored.documentKind !== 'memo' ? 'document' : 'memo');
      setQueryAttemptId(attemptId);
    };
    // The document's post can have moved during the consent: the page the return landed on is then not its page any more.
    const post = record?.contributionId ?? record?.calloutId;
    if (!record || !post || followedAttempt.current === attemptId) {
      complete();
      return;
    }
    const { pathname } = location;
    const token = returnToken.current;
    void readPost({ variables: { id: post } })
      .then(({ data }) => {
        if (returnToken.current !== token) return; // this return is no longer the latest
        const found = data?.post?.__typename === 'Post' ? data.post : undefined;
        const page = found?.url;
        if (!page || pathname === page || pathname.startsWith(`${page}/`)) {
          complete();
          return;
        }
        followedAttempt.current = attemptId;
        storageReadForAttempt.current = undefined; // the page it goes to captures the return again
        setCapture(undefined);
        writeMemoSigningReturnRecord(attemptId, { ...record, calloutId: found.parentPost?.id ?? record.calloutId });
        navigate(`${page}?signingAttemptId=${attemptId}`, { replace: true });
      })
      .catch(() => {
        if (returnToken.current === token) complete();
      });
  }, [capture, currentUserLoading, location, navigate, readPost, routeSettlement, userModel]);

  const returnedAttempt = returnAttempt.data?.completeSignature;
  const returnedAttemptMatches = Boolean(queryAttemptId && returnedAttempt?.id === queryAttemptId);
  const returnedStatus = returnedAttemptMatches && returnedAttempt ? RETURN_STAGES[returnedAttempt.status] : undefined;
  const isSignedWithDocument = returnedStatus === 'signed' && Boolean(returnedAttempt?.payloadFile);

  useEffect(() => {
    if (!capture || !returnedAttemptMatches || !returnRecord) return;

    setRestoreExpectedAttemptId(capture.attemptId);
    setRestoreResolution(current => (current?.attemptId === capture.attemptId ? current : undefined));
    setRestoreIntent({
      attemptId: capture.attemptId,
      calloutId: returnRecord.calloutId,
      documentId: returnRecord.documentId,
      documentKind: returnRecord.documentKind,
      kind: returnRecord.kind,
      contributionId: returnRecord.contributionId,
      refreshMemo: isSignedWithDocument,
    });
    setReturnRecord(undefined);
  }, [capture, isSignedWithDocument, returnRecord, returnedAttemptMatches, setRestoreIntent, setRestoreResolution]);

  const signingStage: MemoSigningStage | undefined = queryAttemptId
    ? returnAttempt.loading || !returnAttempt.called
      ? 'checking'
      : returnAttempt.error
        ? 'return-error'
        : returnAttempt.data?.completeSignature && !returnedAttemptMatches
          ? undefined
          : !returnedStatus || (returnedStatus === 'signed' && !isSignedWithDocument)
            ? 'return-error'
            : returnedStatus
    : undefined;

  const completedSignature =
    isSignedWithDocument && returnedAttempt ? signatureActions.view(returnedAttempt) : undefined;

  const close = () => {
    if (!queryAttemptId) return;
    setDismissedAttemptId(queryAttemptId);
  };

  useEffect(() => {
    if (
      !dismissedAttemptId ||
      restoreResolution?.attemptId !== dismissedAttemptId ||
      !restoreResolution.focusTarget?.isConnected
    ) {
      return;
    }
    restoreResolution.focusTarget.focus();
  }, [dismissedAttemptId, restoreResolution]);

  useEffect(() => {
    if (
      !queryAttemptId ||
      restoreExpectedAttemptId !== queryAttemptId ||
      restoreResolution?.attemptId !== queryAttemptId
    ) {
      return;
    }
    setRestoreReadyAttemptId(queryAttemptId);
  }, [queryAttemptId, restoreExpectedAttemptId, restoreResolution]);

  const waitingForRestore = Boolean(
    queryAttemptId &&
      ((returnRecord?.attemptId === queryAttemptId && (returnAttempt.loading || returnedAttemptMatches)) ||
        (restoreExpectedAttemptId === queryAttemptId && restoreReadyAttemptId !== queryAttemptId))
  );
  const open = Boolean(signingStage && queryAttemptId !== dismissedAttemptId && !waitingForRestore);
  if (!signingStage) return null;

  return (
    <MemoSigningDialog
      open={open}
      onOpenChange={nextOpen => !nextOpen && close()}
      mode="signing"
      subject={returnSubject}
      stage={signingStage}
      completedSignature={completedSignature}
      onContinue={() => undefined}
      onVerify={signatureActions.verify}
      onDownload={document => void signatureActions.download(document)}
      downloadingDocumentIds={signatureActions.downloadingDocumentIds}
      verifyDisabled={signatureActions.verifyDisabled}
      onClose={close}
      onCloseAutoFocus={event => {
        const focusTarget =
          restoreResolution && restoreResolution.attemptId === queryAttemptId
            ? restoreResolution.focusTarget
            : undefined;
        if (!focusTarget?.isConnected) return;
        event.preventDefault();
        focusTarget.focus();
      }}
    />
  );
}
