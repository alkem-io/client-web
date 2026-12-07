import { cn, fileImageSize } from '@/crd/lib/utils';

export type StackedAvatarItem = {
  initials: string;
  avatarUrl?: string;
  avatarColor: string;
  name?: string;
};

type StackedAvatarsProps = {
  primary: StackedAvatarItem;
  secondary?: StackedAvatarItem;
  className?: string;
  loading?: 'lazy' | 'eager';
};

export function StackedAvatars({ primary, secondary, className, loading }: StackedAvatarsProps) {
  if (secondary) {
    return (
      <div className={cn('relative size-11', className)}>
        {/* Secondary avatar (behind) */}
        <div
          className="absolute top-0 left-0 size-8 overflow-hidden flex items-center justify-center rounded-lg border-2 border-card z-[1]"
          style={{ background: secondary.avatarColor }}
        >
          {secondary.avatarUrl ? (
            <img
              src={fileImageSize(secondary.avatarUrl, 'small')}
              alt={secondary.name ?? ''}
              loading={loading}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-badge text-primary-foreground">{secondary.initials}</span>
          )}
        </div>
        {/* Primary avatar (in front) */}
        <div
          className="absolute bottom-0 right-0 size-[34px] overflow-hidden flex items-center justify-center rounded-lg border-[2.5px] border-card z-[2] shadow-[var(--elevation-sm)]"
          style={{ background: primary.avatarColor }}
        >
          {primary.avatarUrl ? (
            <img
              src={fileImageSize(primary.avatarUrl, 'small')}
              alt={primary.name ?? ''}
              loading={loading}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-badge font-bold text-primary-foreground">{primary.initials}</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'size-10 overflow-hidden flex items-center justify-center rounded-lg border-[2.5px] border-card shadow-[var(--elevation-sm)]',
        className
      )}
      style={{ background: primary.avatarColor }}
    >
      {primary.avatarUrl ? (
        <img
          src={fileImageSize(primary.avatarUrl, 'small')}
          alt={primary.name ?? ''}
          loading={loading}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="text-label text-primary-foreground">{primary.initials}</span>
      )}
    </div>
  );
}
