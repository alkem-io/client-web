import { BellOff, MailOpen, RefreshCw, Settings, X } from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { NotificationItem } from '@/crd/components/notifications/NotificationItem';
import { useScreenSize } from '@/crd/hooks/useMediaQuery';
import type { CrdNotificationFilter, CrdNotificationItemData } from '@/crd/layouts/types';
import { cn } from '@/crd/lib/utils';
import { Button } from '@/crd/primitives/button';
import { Dialog, DialogContent, DialogTitle } from '@/crd/primitives/dialog';
import { Skeleton } from '@/crd/primitives/skeleton';

/** Phones get the larger touch-friendly controls; from the `sm` breakpoint up, the compact desktop size. */
const headerButtonClass = 'size-9 sm:size-7 text-muted-foreground';
const headerIconClass = 'size-6 sm:size-4';

type NotificationsPanelProps = {
  open: boolean;
  onClose: () => void;
  items: CrdNotificationItemData[];
  filters: CrdNotificationFilter[];
  selectedFilter: string;
  loading?: boolean;
  busy?: boolean;
  error?: string;
  onRetry?: () => void;
  hasMore?: boolean;
  /** Newer notifications than the listed ones exist; the panel offers to show them. */
  hasNewNotifications?: boolean;
  settingsHref?: string;
  onFilterChange: (key: string) => void;
  onMarkAllRead: () => void;
  onLoadMore: () => void;
  onShowNewNotifications?: () => void;
  onNotificationClick?: (notification: CrdNotificationItemData) => void;
  onRead?: (id: string) => void;
  onUnread?: (id: string) => void;
  onArchive?: (id: string) => void;
};

function NotificationSkeleton() {
  return (
    <div className="flex gap-3 p-4 border-b border-border">
      <Skeleton className="h-10 w-10 rounded-full shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-[70%]" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-2.5 w-16" />
      </div>
    </div>
  );
}

export function NotificationsPanel({
  open,
  onClose,
  items,
  filters,
  selectedFilter,
  loading,
  busy,
  error,
  onRetry,
  hasMore,
  hasNewNotifications,
  settingsHref,
  onFilterChange,
  onMarkAllRead,
  onLoadMore,
  onShowNewNotifications,
  onNotificationClick,
  onRead,
  onUnread,
  onArchive,
}: NotificationsPanelProps) {
  const { t } = useTranslation('crd-notifications');
  const { isSmallScreen } = useScreenSize();
  const listRef = useRef<HTMLDivElement>(null);

  const showEmpty = items.length === 0 && !loading && !error;
  const showSkeletons = loading && items.length === 0;

  return (
    <Dialog open={open} onOpenChange={isOpen => !isOpen && onClose()}>
      <DialogContent
        className={cn(
          'max-w-none h-[100dvh] sm:h-[560px] md:h-[600px] sm:max-w-lg md:max-w-xl rounded-none sm:rounded-lg p-0 gap-0 overflow-hidden flex flex-col',
          // Full screen on a small screen, like the chat panel: pinned to the edges, no panel border.
          isSmallScreen && 'inset-0 translate-x-0 translate-y-0 border-none'
        )}
        hideClose={true}
        aria-describedby={undefined}
      >
        {/* Header */}
        <div className="flex items-center justify-between pl-4 pr-2 py-2 sm:pr-2.5 sm:pt-[10px] sm:pb-3 border-b border-border bg-muted/30">
          <DialogTitle className="text-card-title">{t('notifications.title')}</DialogTitle>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className={headerButtonClass}
              aria-label={t('notifications.markAllRead')}
              disabled={busy}
              onClick={onMarkAllRead}
            >
              <MailOpen aria-hidden="true" className={headerIconClass} />
            </Button>
            {settingsHref && (
              <Button variant="ghost" size="icon" className={headerButtonClass} asChild={true}>
                <a href={settingsHref} aria-label={t('notifications.settings')}>
                  <Settings aria-hidden="true" className={headerIconClass} />
                </a>
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className={headerButtonClass}
              aria-label={t('notifications.close')}
              onClick={onClose}
            >
              <X aria-hidden="true" className={headerIconClass} />
            </Button>
          </div>
        </div>

        {/* Filter chips */}
        {filters.length > 0 && (
          <div className="flex gap-1 px-4 py-1.5 border-b border-border overflow-x-auto">
            {filters.map(filter => (
              <Button
                key={filter.key}
                variant={selectedFilter === filter.key ? 'secondary' : 'ghost'}
                size="sm"
                className="h-7 text-caption rounded-full shrink-0"
                disabled={busy}
                onClick={() => onFilterChange(filter.key)}
              >
                {filter.hasUnread && <span aria-hidden="true" className="size-1.5 rounded-full bg-primary shrink-0" />}
                {filter.label}
              </Button>
            ))}
          </div>
        )}

        {/* Notification list */}
        <div ref={listRef} className="flex-1 overflow-y-auto">
          {/* New notifications: offered, never pushed in above what the user is reading */}
          <div aria-live="polite" className="sticky top-0 z-10">
            {hasNewNotifications && onShowNewNotifications && (
              <div className="flex justify-center p-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-7 rounded-full text-caption shadow-sm"
                  onClick={() => {
                    onShowNewNotifications();
                    listRef.current?.scrollTo({ top: 0 });
                  }}
                >
                  <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
                  {t('notifications.newNotifications')}
                </Button>
              </div>
            )}
          </div>
          {error && (
            <div className="flex items-center justify-between gap-2 p-4">
              <p role="alert">{error}</p>
              <Button variant="outline" onClick={onRetry}>
                {t('notifications.retry')}
              </Button>
            </div>
          )}
          {showSkeletons && (
            <output aria-label={t('notifications.loading')}>
              {Array.from({ length: 5 }).map((_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: skeleton placeholders
                <NotificationSkeleton key={i} />
              ))}
            </output>
          )}

          {!showSkeletons &&
            items.map(item => (
              <NotificationItem
                key={item.id}
                notification={item}
                onClick={busy ? undefined : onNotificationClick}
                onRead={busy ? undefined : onRead}
                onUnread={busy ? undefined : onUnread}
                onArchive={busy ? undefined : onArchive}
              />
            ))}

          {/* Empty state */}
          {showEmpty && (
            <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
              <BellOff aria-hidden="true" className="h-10 w-10 text-muted-foreground opacity-50 mb-3" />
              <p className="text-subsection-title mb-1 text-foreground">{t('notifications.emptyTitle')}</p>
              <p className="text-body text-muted-foreground max-w-[280px] leading-normal">
                {t('notifications.emptyMessage')}
              </p>
            </div>
          )}

          {/* Load more */}
          {hasMore && items.length > 0 && !loading && (
            <div className="flex justify-center p-3 border-t border-border bg-muted/30">
              <Button
                variant="ghost"
                size="sm"
                className="w-full h-8 text-caption"
                onClick={onLoadMore}
                disabled={busy}
              >
                {t('notifications.loadMore')}
              </Button>
            </div>
          )}

          {/* Loading more indicator */}
          {loading && items.length > 0 && (
            <output className="flex justify-center py-3" aria-label={t('notifications.loading')}>
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-border border-t-transparent" />
            </output>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
