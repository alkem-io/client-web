import { Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { usePublicWhiteboardDocumentQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import { useFullscreen } from '@/core/ui/fullscreen/useFullscreen';
import { CrdFullscreenButton } from '@/crd/components/common/CrdFullscreenButton';
import { Loading } from '@/crd/components/common/Loading';
import { ShareButton } from '@/crd/components/common/ShareButton';
import { JoinWhiteboardDialog } from '@/crd/components/whiteboard/JoinWhiteboardDialog';
import { WhiteboardAccessEndedNotice } from '@/crd/components/whiteboard/WhiteboardAccessEndedNotice';
import { WhiteboardErrorState } from '@/crd/components/whiteboard/WhiteboardErrorState';
import { useMediaQuery } from '@/crd/hooks/useMediaQuery';
import { exchangeOffer, type OfferExchange } from '@/domain/collaboration/whiteboard/guestAccess/exchangeOffer';
import { anonymizeGuestName } from '@/domain/collaboration/whiteboard/guestAccess/utils/anonymizeGuestName';
import { validateGuestName } from '@/domain/collaboration/whiteboard/guestAccess/utils/guestNameValidator';
import { resolveWhiteboardGuestIdentity } from '@/domain/collaboration/whiteboard/guestAccess/utils/resolveWhiteboardGuestIdentity';
import {
  setGuestName,
  setGuestWhiteboardUrl,
} from '@/domain/collaboration/whiteboard/guestAccess/utils/sessionStorage';
import { nativeWhiteboard } from '@/domain/collaboration/whiteboard/nativeWhiteboard';
import buildGuestShareUrl from '@/domain/collaboration/whiteboard/utils/buildGuestShareUrl';
import { buildLoginUrl, buildSignUpUrl } from '@/main/routing/urlBuilders';
import CrdWhiteboardDialog from './CrdWhiteboardDialog';
import { CrdWhiteboardSaveStatus } from './CrdWhiteboardSaveStatus';

/** The exchange's public reasons that have their own wording; any other refusal reads as a server error. */
const REFUSAL_WORDING: Record<string, 'notFound' | 'invalidOffer' | 'sessionEnded'> = {
  offer_unavailable: 'notFound',
  invalid_offer: 'invalidOffer',
  session_ended: 'sessionEnded',
};

/**
 * The collaboration end reasons that mean the visitor's access ended. The server sends the same `forbidden` for sharing
 * switched off, an expired link, an expired guest session and any other lost grant, so the notice names no cause.
 */
const ACCESS_ENDED_REASONS = ['forbidden', 'document-deleted'];

/**
 * /public/whiteboard/:whiteboardId (legacy 71f8 TopLevelRoutes.tsx:63-67): the bare alias exchanges the whiteboard's
 * offer, an issued link (`#offer=<token>`, kept in the fragment so no log carries it) exchanges its token; the page then
 * opens the Document the exchange admitted, with the access the offer grants.
 */
export default function CrdPublicWhiteboardPage() {
  const { whiteboardId = '' } = useParams<{ whiteboardId: string }>();
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation('crd-whiteboard');
  const { t: tCommon } = useTranslation('crd-common');
  const { data: foundation } = useNativeFoundation();
  const isSmallScreen = useMediaQuery('(max-width: 599.95px)');
  const { fullscreen, setFullscreen } = useFullscreen();
  const [attempt, setAttempt] = useState(0);
  const [admitted, setAdmitted] = useState<{ link: string; exchange: OfferExchange }>();
  const [lastSuccessfulSavedDate, setLastSuccessfulSavedDate] = useState<Date>();
  const [consecutiveSaveErrors, setConsecutiveSaveErrors] = useState(0);
  // The name the others see (RUL-03): a visitor's own entry, kept for the tab; a signed-in person's first name and initial.
  const [joinedAs, setJoinedAs] = useState(() => resolveWhiteboardGuestIdentity().guestName);
  const [nameEntry, setNameEntry] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  // Any #offer parameter, even an empty one, makes this an issued link: it exchanges its token, never the bare alias.
  const fragment = new URLSearchParams(hash.slice(1));
  const token = fragment.has('offer') ? (fragment.get('offer') ?? '') : undefined;

  // An exchange answer belongs to the link it admitted: while a changed route or fragment is admitted, nothing old shows.
  const link = JSON.stringify([whiteboardId, token ?? null, attempt]);
  useEffect(() => {
    let current = true;
    const admit = (exchange: OfferExchange) => current && setAdmitted({ link, exchange });
    exchangeOffer(token === undefined ? { whiteboard: whiteboardId } : { token }).then(admit, () =>
      admit({ error: 'exchange_unavailable' })
    );
    return () => {
      current = false;
    };
  }, [link, whiteboardId, token]);
  const exchange = admitted?.link === link ? admitted.exchange : undefined;

  // A bare alias with no live courtesy offer still opens for a viewer whose own grant reads the Document (a member, or a
  // guest who signed up and kept the guest grant, L158); anyone else gets the refusal from the read. A refused issued
  // link (revoked, expired) always shows its refusal.
  const targetId =
    exchange && 'targetId' in exchange
      ? exchange.targetId
      : exchange?.error === 'offer_unavailable' && token === undefined
        ? whiteboardId
        : undefined;
  const { data, error, refetch } = usePublicWhiteboardDocumentQuery({
    variables: { id: targetId ?? '' },
    skip: !targetId,
  });
  const board = data?.node && 'can' in data.node ? data.node : undefined;

  const failure =
    exchange && 'error' in exchange && !targetId
      ? (REFUSAL_WORDING[exchange.error] ?? 'serverError')
      : error
        ? 'serverError'
        : data && !board
          ? 'notFound'
          : undefined;
  if (failure) {
    const retry = () => {
      if (error) {
        void refetch();
        return;
      }
      setAttempt(count => count + 1);
    };
    return (
      <div className="w-full h-screen overflow-hidden relative">
        <WhiteboardErrorState
          title={t(`error.${failure}.title`)}
          message={t(`error.${failure}.message`)}
          onRetry={failure === 'serverError' || failure === 'sessionEnded' ? retry : undefined}
        />
      </div>
    );
  }

  if (!board) {
    return (
      <div className="w-full h-screen overflow-hidden relative">
        <Loading />
      </div>
    );
  }

  const actor = foundation?.viewer.actor;
  const registered = Boolean(foundation?.viewer.session.authenticated && actor && actor.actorType !== 'guest');
  const ownName =
    registered && actor && 'firstName' in actor ? anonymizeGuestName(actor.firstName, actor.lastName) : undefined;
  // The editor reads the name from the tab's storage when it mounts, so it is stored before the editor renders.
  if (ownName && resolveWhiteboardGuestIdentity().guestName !== ownName) setGuestName(ownName);
  if (!registered && !joinedAs) {
    const entered = nameEntry.trim();
    const { reason } = validateGuestName(entered);
    const nameError = reason && t(`join.error.${reason}`);
    return (
      <div className="w-full h-screen overflow-hidden relative">
        <JoinWhiteboardDialog
          open={true}
          value={nameEntry}
          error={nameError}
          touched={nameTouched}
          onChange={setNameEntry}
          onBlur={() => setNameTouched(true)}
          onSubmit={() => {
            setNameTouched(true);
            if (nameError) return;
            setGuestName(entered);
            setJoinedAs(entered);
          }}
          onSignIn={() => {
            setGuestWhiteboardUrl(pathname + hash);
            navigate(buildLoginUrl(pathname));
          }}
        />
      </div>
    );
  }

  const whiteboard = nativeWhiteboard(board, board.about?.displayName || t('editor.untitled'));
  const handleClose = () => {
    if (fullscreen) setFullscreen(false);
    // A guest session is authenticated too (server session.go:72); only a registered actor goes home.
    if (foundation?.viewer.session.authenticated && foundation.viewer.actor?.actorType !== 'guest') {
      navigate('/home');
      return;
    }
    // The issued link's token stays in local return state only, never in a URL a server would log.
    setGuestWhiteboardUrl(pathname + hash);
    navigate(buildSignUpUrl(pathname));
  };

  return (
    <Suspense fallback={<Loading />}>
      <CrdWhiteboardDialog
        entities={{ whiteboard }}
        lastSuccessfulSavedDate={lastSuccessfulSavedDate}
        actions={{
          onCancel: handleClose,
          onChangeDisplayName: async () => {},
          onDelete: async () => {},
          setLastSuccessfulSavedDate,
          setConsecutiveSaveErrors,
        }}
        options={{
          show: true,
          canEdit: board.can.edit,
          canDelete: false,
          dialogTitle: whiteboard.profile.displayName,
          fullscreen: fullscreen || isSmallScreen,
          readOnlyDisplayName: true,
          notice: state =>
            state.kind === 'ended' && ACCESS_ENDED_REASONS.includes(state.reason) ? (
              <WhiteboardAccessEndedNotice />
            ) : null,
          headerActions: () => (
            <>
              {/* The admitted link itself: an issued link keeps its token, since its offer may have no courtesy alias. */}
              <ShareButton url={`${buildGuestShareUrl(whiteboardId)}${token === undefined ? '' : `#offer=${token}`}`} />
              {!isSmallScreen && <CrdFullscreenButton label={tCommon('fullscreen')} />}
              <CrdWhiteboardSaveStatus isSaved={consecutiveSaveErrors < 6} date={lastSuccessfulSavedDate} />
            </>
          ),
        }}
      />
    </Suspense>
  );
}
