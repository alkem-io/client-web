import { type ComponentType, Fragment } from 'react';
import { cn, fileImageSize } from '@/crd/lib/utils';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/crd/primitives/breadcrumb';

export type BreadcrumbTrailItem = {
  label: string;
  href?: string;
  icon?: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  /**
   * Space/subspace identity image rendered as a small rounded square before the
   * label (L0 hops pass the cardBanner, subspaces their avatar). Falls back to
   * initials when `src` is missing. Takes precedence over `icon`.
   */
  avatar?: { src?: string; initials: string };
};

type BreadcrumbsTrailProps = {
  items: BreadcrumbTrailItem[];
  className?: string;
};

type CrumbVisualProps = {
  avatar?: BreadcrumbTrailItem['avatar'];
  icon?: BreadcrumbTrailItem['icon'];
  className?: string;
};

export function CrumbVisual({ avatar, icon: Icon, className }: CrumbVisualProps) {
  if (avatar) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-primary/15 text-primary text-badge',
          className
        )}
      >
        {avatar.src ? (
          <img src={fileImageSize(avatar.src, 'small')} alt="" className="size-full object-cover" />
        ) : (
          avatar.initials
        )}
      </span>
    );
  }

  return Icon ? <Icon aria-hidden={true} className={cn('size-3.5 shrink-0', className)} /> : null;
}

export function BreadcrumbsTrail({ items, className }: BreadcrumbsTrailProps) {
  if (items.length === 0) return null;

  return (
    <Breadcrumb className={cn('hidden md:inline-flex', className)}>
      <BreadcrumbList>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <Fragment key={`${item.label}|${item.href ?? ''}`}>
              {index > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                <CrumbVisual avatar={item.avatar} icon={item.icon} />
                {isLast ? (
                  <BreadcrumbPage className="font-medium">{item.label}</BreadcrumbPage>
                ) : item.href ? (
                  <BreadcrumbLink href={item.href}>{item.label}</BreadcrumbLink>
                ) : (
                  <span>{item.label}</span>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
