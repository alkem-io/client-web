import { Bot, Building2, ExternalLink, MapPin, MoreHorizontal, User, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CollapsibleTagList } from '@/crd/components/common/CollapsibleTagList';
import { safeHttpUrl } from '@/crd/lib/safeHttpUrl';
import { cn } from '@/crd/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/crd/primitives/avatar';
import { Card, CardContent } from '@/crd/primitives/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/crd/primitives/dropdown-menu';
import { IconButton } from '@/crd/primitives/icon-button';

/**
 * Plain CRD data for one contributor card. Mirrors the existing
 * member-card visual (`SpaceMembers` UserCard/OrganizationCard) so contributors
 * render with the same avatar / name / role-label treatment. Location fields are
 * present only for users/orgs; coordinates only when valid (drives the map plot).
 */
export type ContributorCardType = 'user' | 'organization' | 'virtualContributor';

export type ContributorCardData = {
  id: string;
  type: ContributorCardType;
  name: string;
  avatarUrl?: string;
  roleLabel?: string;
  href?: string;
  /** Human-readable "city, country" label, if any. */
  locationLabel?: string;
  /** Precise coordinates — set only when `hasValidCoordinates` is true. */
  latitude?: number;
  longitude?: number;
  hasValidCoordinates: boolean;
  /** Profile tagline. Users get an italic fallback when absent; org/VC get no row. */
  tagline?: string;
  /** The merged tag list (users: skills + keywords; org/VC: keywords + capabilities; deduped); the card shows as many as fit on one row, then a "+N" chip. */
  tags?: string[];
  /** Organisations only. The platform-wide associates count; 0 is a value, not absence. */
  associatesCount?: number;
  /** Organisations only. Already normalised by the server — used as delivered. */
  websiteUrl?: string;
  /** Users only. A ready, localised "Oct 2023"-style label, decorated at render time. */
  joinedMonthLabel?: string;
  /** Whether the viewer may message this contributor (decided by the connector: type, signed in, not self). */
  canMessage?: boolean;
};

type ContributorCardProps = {
  contributor: ContributorCardData;
  onContributorClick?: (href: string) => void;
  /** Opens the Message action for this card. The "…" menu offers "Message" only when this is set. */
  onMessage?: (contributor: ContributorCardData) => void;
  className?: string;
};

const TYPE_ICON = {
  user: User,
  organization: Building2,
  virtualContributor: Bot,
} as const;

export function ContributorCard({ contributor, onContributorClick, onMessage, className }: ContributorCardProps) {
  const { t } = useTranslation('crd-space');
  const Icon = TYPE_ICON[contributor.type];
  const isOrg = contributor.type === 'organization';
  const isVc = contributor.type === 'virtualContributor';
  const href = contributor.href;
  const websiteUrl = /^https?:\/\//i.test(contributor.websiteUrl ?? '')
    ? safeHttpUrl(contributor.websiteUrl)
    : undefined;

  const handleClick = (e: React.MouseEvent) => {
    if (href && onContributorClick) {
      e.preventDefault();
      onContributorClick(href);
    }
  };

  const avatar = (
    <Avatar className={cn('w-12 h-12 border border-border', isOrg && 'rounded-md')}>
      {contributor.avatarUrl && (
        <AvatarImage src={contributor.avatarUrl} alt={contributor.name} className={cn(isOrg && 'rounded-md')} />
      )}
      <AvatarFallback className={cn('text-card-title', isOrg && 'rounded-md')}>
        {contributor.name.charAt(0).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  );

  // Tagline: two-line clamp for everyone; a user with none gets the italic
  // fallback, an organisation/VC with none gets no row at all.
  const hasTagline = Boolean(contributor.tagline);
  const showTaglineRow = hasTagline || contributor.type === 'user';

  // Organisation bottom line: shown whenever associatesCount is a number,
  // including zero — `typeof` distinguishes 0 from "not applicable".
  const showAssociatesLine = isOrg && typeof contributor.associatesCount === 'number';
  const showJoinedLine = contributor.type === 'user' && Boolean(contributor.joinedMonthLabel);

  const hasTags = Boolean(contributor.tags && contributor.tags.length > 0);
  const hasLocation = !isVc && Boolean(contributor.locationLabel);
  // With nothing between the tagline and the bottom line (joined date /
  // associates), the tagline takes the free height and centres in it, instead
  // of sitting under the header with the gap all above the bottom line.
  const centerTagline = !hasTags && !hasLocation && (showJoinedLine || showAssociatesLine);

  return (
    <Card className={cn('h-full overflow-hidden hover:shadow-md transition-shadow', className)}>
      {/* `[&:last-child]:pb-0` too: `p-0` alone leaves the primitive's
          `[&:last-child]:pb-6`, adding 24px under the bottom line. */}
      <CardContent className="flex h-full flex-col p-0 [&:last-child]:pb-0">
        <div className="p-4 flex items-start gap-3">
          {href ? (
            <a
              href={href}
              onClick={handleClick}
              aria-label={contributor.name}
              tabIndex={-1}
              className={cn('shrink-0', isOrg ? 'rounded-md' : 'rounded-full')}
            >
              {avatar}
            </a>
          ) : (
            <div className="shrink-0">{avatar}</div>
          )}
          <div className="min-w-0 flex-1">
            {href ? (
              <a
                href={href}
                onClick={handleClick}
                className="block truncate text-card-title text-foreground transition-colors hover:text-primary focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {contributor.name}
              </a>
            ) : (
              <span className="block text-card-title text-foreground truncate">{contributor.name}</span>
            )}
            {contributor.roleLabel && (
              <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-caption font-medium border border-border bg-muted text-muted-foreground">
                <Icon className="w-3 h-3" aria-hidden="true" />
                {t(`members.role.${contributor.roleLabel}` as 'members.role.lead')}
              </span>
            )}
          </div>
          {/* Control cluster: website (organisations only), then the "…"
              actions menu — same outermost position on every card type. */}
          <div className="flex shrink-0 items-center gap-1">
            {isOrg && websiteUrl && (
              <a
                href={websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('contributors.card.website', { name: contributor.name })}
                className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
            {(href || contributor.canMessage) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild={true}>
                  <IconButton
                    variant="ghost"
                    tooltipLabel={t('contributors.card.actions', { name: contributor.name })}
                    className="h-8 w-8 text-muted-foreground"
                  >
                    <MoreHorizontal aria-hidden="true" />
                  </IconButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {href && (
                    <DropdownMenuItem asChild={true}>
                      <a href={href} target="_blank" rel="noopener noreferrer">
                        {t('contributors.card.viewProfile')}
                        <span className="sr-only">{t('contributors.card.opensInNewTab')}</span>
                      </a>
                    </DropdownMenuItem>
                  )}
                  {contributor.canMessage && onMessage && (
                    <DropdownMenuItem onSelect={() => onMessage(contributor)}>
                      {t('contributors.card.message')}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
        <div className="flex flex-1 flex-col px-4 pb-4">
          {showTaglineRow && (
            // pb-1 evens the gaps when centred: 16px header padding above,
            // the bottom line's 12px pt-3 + 4px below.
            <div className={cn(centerTagline && 'flex flex-1 flex-col justify-center pb-1')}>
              {hasTagline ? (
                <p className="line-clamp-2 text-body text-muted-foreground">{contributor.tagline}</p>
              ) : (
                <p className="line-clamp-2 text-body text-muted-foreground italic">
                  {t('contributors.card.taglineFallback')}
                </p>
              )}
            </div>
          )}
          {/* One row, in stored order; tags that don't fit collapse into a "+N" chip. */}
          {hasTags && <CollapsibleTagList tags={contributor.tags ?? []} maxRows={1} className="mt-3" />}
          {hasLocation && (
            <div className="mt-3 flex items-center gap-1 text-caption text-muted-foreground">
              <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{contributor.locationLabel}</span>
            </div>
          )}
          {showAssociatesLine && (
            <div className="mt-auto pt-3 flex items-center gap-1 text-caption text-muted-foreground">
              <Users className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>{t('contributors.card.associates', { count: contributor.associatesCount })}</span>
            </div>
          )}
          {showJoinedLine && (
            <div className="mt-auto pt-3 text-caption text-muted-foreground">
              {t('contributors.card.joined', { date: contributor.joinedMonthLabel })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
