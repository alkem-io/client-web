import { useEffect, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import type { ClosestAncestor } from '@/core/40XErrorHandler/40XErrors';
import { UrlType } from '@/core/apollo/generated/graphql-schema';
import { useNativeSpaceCardQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import useNavigate from '@/core/routing/useNavigate';
import { CrdRedirectDialog } from '@/crd/components/error/CrdRedirectDialog';
import { fileImageSize } from '@/crd/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/crd/primitives/avatar';
import { Skeleton } from '@/crd/primitives/skeleton';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';

const REDIRECT_COUNTDOWN_SECONDS = 10;

type AncestorSpaceCardSlotProps = {
  spaceId: string;
};

/**
 * Inline space card rendered inside the CRD redirect dialog. Kept in the
 * integration layer so we don't pull the native card read (NativeSpaceCard) into `src/crd/`.
 */
function AncestorSpaceCardSlot({ spaceId }: AncestorSpaceCardSlotProps) {
  const { data, loading } = useNativeSpaceCardQuery({
    variables: { id: spaceId },
    skip: !spaceId,
  });

  if (loading) {
    return (
      <div className="flex items-center gap-3 rounded-md border bg-card p-3">
        <Skeleton className="size-12 rounded-md" />
        <Skeleton className="h-4 w-40" />
      </div>
    );
  }

  const space = data?.node?.__typename === 'Space' ? data.node : undefined;
  if (!space) {
    return null;
  }

  const avatarUrl = aboutImage(space.about, 'avatar')?.uri;
  const cardBannerUrl = aboutImage(space.about, 'card')?.uri;
  const displayName = space.about.displayName ?? '';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <a
      href={space.url ?? undefined}
      className="flex items-center gap-3 rounded-md border bg-card p-3 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      {cardBannerUrl ? (
        <img alt="" src={fileImageSize(cardBannerUrl, 'small')} className="size-12 rounded-md object-cover" />
      ) : (
        <Avatar className="size-12 rounded-md">
          <AvatarImage src={avatarUrl} alt="" />
          <AvatarFallback className="rounded-md">{initial}</AvatarFallback>
        </Avatar>
      )}
      <span className="text-body-emphasis text-foreground">{displayName}</span>
    </a>
  );
}

type CrdRedirectToAncestorDialogProps = {
  closestAncestor: ClosestAncestor;
};

export function CrdRedirectToAncestorDialog({ closestAncestor }: CrdRedirectToAncestorDialogProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [closed, setClosed] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_COUNTDOWN_SECONDS);
  const [cancelled, setCancelled] = useState(false);

  // Reset internal state when the closest ancestor changes (matches the MUI
  // implementation's reopen-on-change behavior).
  useEffect(() => {
    setClosed(false);
    setSecondsLeft(REDIRECT_COUNTDOWN_SECONDS);
    setCancelled(false);
  }, [closestAncestor.url]);

  useEffect(() => {
    if (closed || cancelled) return;

    const timer = setInterval(() => {
      setSecondsLeft(prev => {
        const next = prev - 1;
        if (next <= 0) {
          clearInterval(timer);
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [closed, cancelled, closestAncestor.url]);

  useEffect(() => {
    if (closed || cancelled || secondsLeft > 0) return;
    navigate(closestAncestor.url);
  }, [secondsLeft, closed, cancelled, closestAncestor.url, navigate]);

  const handleGoNow = () => {
    navigate(closestAncestor.url);
  };

  const handleCancelCountdown = () => {
    setCancelled(true);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setClosed(true);
    }
  };

  const ancestorSlot =
    closestAncestor.type === UrlType.Space && closestAncestor.space?.id ? (
      <AncestorSpaceCardSlot spaceId={closestAncestor.space.id} />
    ) : undefined;

  return (
    <CrdRedirectDialog
      open={!closed}
      onOpenChange={handleOpenChange}
      title={t('components.urlResolver.redirectDialog.title')}
      message={
        <Trans
          i18nKey="components.urlResolver.redirectDialog.message"
          components={{
            br: <br />,
          }}
        />
      }
      countdownLabel={t('components.urlResolver.redirectDialog.countdown', { seconds: secondsLeft })}
      cancelCountdownLabel={t('components.urlResolver.redirectDialog.cancelCountdown')}
      goNowLabel={t('components.urlResolver.redirectDialog.goNow')}
      cancelled={cancelled}
      onCancelCountdown={handleCancelCountdown}
      onGoNow={handleGoNow}
      ancestorSlot={ancestorSlot}
    />
  );
}
