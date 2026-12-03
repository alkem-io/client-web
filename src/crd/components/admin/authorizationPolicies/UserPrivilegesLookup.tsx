import { useTranslation } from 'react-i18next';
import { SearchField } from '@/crd/forms/SearchField';

export type UserPrivilegesOption = { id: string; label: string };

type UserPrivilegesLookupProps = {
  searchTerm: string;
  onSearchTermChange: (value: string) => void;
  users: UserPrivilegesOption[];
  loadingUsers: boolean;
  onSelectUser: (userId: string) => void;
};

export function UserPrivilegesLookup({
  searchTerm,
  onSearchTermChange,
  users,
  loadingUsers,
  onSelectUser,
}: UserPrivilegesLookupProps) {
  const { t } = useTranslation('crd-admin');

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-subheader font-semibold">{t('authPolicies.userLookup')}</h3>
      <SearchField
        value={searchTerm}
        onValueChange={onSearchTermChange}
        placeholder={t('authPolicies.userSearchPlaceholder')}
      />

      {searchTerm && (
        <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto">
          {loadingUsers && <li className="text-caption text-muted-foreground">{t('roleMembers.loading')}</li>}
          {!loadingUsers &&
            users.map(user => (
              <li key={user.id}>
                <button
                  type="button"
                  className="w-full rounded-md px-2 py-1 text-left text-body hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring outline-none"
                  onClick={() => onSelectUser(user.id)}
                >
                  {user.label}
                </button>
              </li>
            ))}
        </ul>
      )}
    </section>
  );
}
