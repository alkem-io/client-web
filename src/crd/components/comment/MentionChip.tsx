import { cn } from '@/crd/lib/utils';

type MentionChipProps = {
  /** The mentioned actor's display name, without the `@`. */
  name: string;
  /** The actor's profile; without it the chip is not a link. */
  href?: string;
  /** Open the profile in a new tab. */
  newTab?: boolean;
  className?: string;
};

/** A mention of a person inside a message, in the colours the composer shows it in. */
export function MentionChip({ name, href, newTab, className }: MentionChipProps) {
  const chipClass = cn('rounded-sm bg-primary/10 px-0.5 text-primary', className);
  if (!href) return <span className={chipClass}>@{name}</span>;
  return (
    <a
      href={href}
      className={cn(
        chipClass,
        'no-underline hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
      )}
      {...(newTab && { target: '_blank', rel: 'noopener noreferrer' })}
    >
      @{name}
    </a>
  );
}
