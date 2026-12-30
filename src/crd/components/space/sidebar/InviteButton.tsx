import { UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/crd/lib/utils';
import { Button } from '@/crd/primitives/button';

type InviteButtonProps = {
  onClick: () => void;
  className?: string;
};

/** Opens the member/virtual-contributor invite flow. */
export function InviteButton({ onClick, className }: InviteButtonProps) {
  const { t } = useTranslation('crd-space');

  return (
    <Button className={cn('w-full gap-2 text-body-emphasis', className)} onClick={onClick}>
      <UserPlus className="w-4 h-4" aria-hidden="true" />
      {t('sidebar.invite')}
    </Button>
  );
}
