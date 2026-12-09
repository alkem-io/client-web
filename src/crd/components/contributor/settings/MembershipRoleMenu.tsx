import { useTranslation } from 'react-i18next';
import { Button } from '@/crd/primitives/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/crd/primitives/dropdown-menu';

export function MembershipRoleMenu({
  roles,
  onSelect,
}: {
  roles?: readonly string[];
  onSelect: (role: string) => void;
}) {
  const { t } = useTranslation('crd-contributorSettings');
  if (!roles?.length) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild={true}>
        <Button type="button" variant="ghost" size="sm">
          {t('user.membership.leave.stepDown')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {roles.map(role => (
          <DropdownMenuItem key={role} onSelect={() => onSelect(role)}>
            {role}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
