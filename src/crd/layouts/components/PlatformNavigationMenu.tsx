import { LayoutGrid } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HeaderLink } from '@/crd/layouts/components/HeaderLink';
import type { CrdPlatformNavigationItem } from '@/crd/layouts/types';
import { cn } from '@/crd/lib/utils';
import { Button } from '@/crd/primitives/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/crd/primitives/dropdown-menu';

type PlatformNavigationMenuProps = {
  items: CrdPlatformNavigationItem[];
  currentPath?: string;
};

export function PlatformNavigationMenu({ items, currentPath }: PlatformNavigationMenuProps) {
  const { t } = useTranslation('crd-layout');
  // The links navigate inside the app, so no page load closes the menu: each link closes it.
  const [open, setOpen] = useState(false);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild={true}>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground max-md:size-11 max-md:[&_svg]:size-5!"
          aria-label={t('header.platformNavigation')}
        >
          <LayoutGrid aria-hidden="true" className="w-5 h-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="p-1 min-w-[200px]">
        <ul className="flex flex-col gap-0.5">
          {items.map(item => {
            const isActive = currentPath?.startsWith(item.href);
            return (
              <li key={item.href}>
                <HeaderLink
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    'flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors cursor-pointer',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                    isActive ? 'bg-accent text-primary' : 'text-foreground hover:bg-accent'
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn('[&>svg]:h-4 [&>svg]:w-4', isActive ? 'text-primary' : 'text-muted-foreground')}
                  >
                    {item.icon}
                  </span>
                  <span
                    className={cn('leading-tight', isActive ? 'text-primary font-medium' : 'text-muted-foreground')}
                  >
                    {item.label}
                  </span>
                </HeaderLink>
              </li>
            );
          })}
        </ul>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
