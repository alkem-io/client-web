import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Button } from '@/crd/primitives/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/crd/primitives/dropdown-menu';

export function membershipRoleLabel(
  t: TFunction<'crd-contributorSettings'>,
  role: string,
  scope: 'membership' | 'organizations'
) {
  return t(`user.${scope}.role.${role.toLowerCase()}` as 'user.membership.role.admin', { defaultValue: role });
}

export function MembershipRoleMenu({
  displayName,
  roles,
  scope = 'membership',
  onSelect,
}: {
  displayName: string;
  roles?: readonly string[];
  scope?: 'membership' | 'organizations';
  onSelect: (role: string) => void;
}) {
  const { t } = useTranslation('crd-contributorSettings');
  if (!roles?.length) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild={true}>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={t('user.membership.leave.stepDownAria', { name: displayName })}
        >
          {t('user.membership.leave.stepDown')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {roles.map(role => (
          <DropdownMenuItem key={role} onSelect={() => onSelect(role)}>
            {membershipRoleLabel(t, role, scope)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
