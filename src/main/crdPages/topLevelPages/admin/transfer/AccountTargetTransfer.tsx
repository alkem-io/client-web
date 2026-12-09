import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccountPicker } from '@/crd/components/admin/transfer/AccountPicker';
import { TransferOperationCard } from '@/crd/components/admin/transfer/TransferOperationCard';
import { UrlResolveField } from '@/crd/components/admin/transfer/UrlResolveField';
import useAccountOwnerByUrl from '@/domain/platformAdmin/management/transfer/shared/useAccountOwnerByUrl';
import useAccountSearch from '@/domain/platformAdmin/management/transfer/shared/useAccountSearch';
import { useDebouncedValue } from '@/main/crdPages/utils/useDebouncedValue';

type AccountTargetTransferProps = {
  title: string;
  description?: string;
  /** Whether the source entity has been resolved from its URL. */
  resolved: boolean;
  currentAccountName?: string;
  /** Already-translated error, if any. */
  error?: string;
  loading: boolean;
  transferLoading: boolean;
  onResolve: (url: string) => void;
  onTransfer: (targetAccountId: string) => void;
};

/**
 * Shared connector for the account-target transfers (Innovation Hub / Pack /
 * Virtual Contributor): resolve the source by URL, search + pick a target
 * account (`useAccountSearch`), then transfer behind a confirmation. The
 * caller supplies the section-specific reused hook's outputs as props.
 */
export function AccountTargetTransfer({
  title,
  description,
  resolved,
  currentAccountName,
  error,
  loading,
  transferLoading,
  onResolve,
  onTransfer,
}: AccountTargetTransferProps) {
  const { t } = useTranslation('crd-admin');
  const { t: tApp } = useTranslation();
  const { results, loading: searchLoading, handleSearch, denied } = useAccountSearch();
  const [targetAccountId, setTargetAccountId] = useState<string>();

  // Debounce the account search so it fires queries on pause, not per keystroke.
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput);
  const handleSearchRef = useRef(handleSearch);
  handleSearchRef.current = handleSearch;
  useEffect(() => {
    handleSearchRef.current(debouncedSearch);
  }, [debouncedSearch]);

  // User and organization directories are authorized separately. Keep eligible
  // results and allow a direct owner URL when either directory is denied.
  const { accountOwner, ownerError, ownerLoading, submit: resolveOwnerByUrl } = useAccountOwnerByUrl();
  const effectiveTargetId = targetAccountId ?? (denied ? accountOwner?.accountId : undefined);

  const options = results.map(result => ({ id: result.accountId, name: result.name }));

  return (
    <TransferOperationCard
      title={title}
      description={description}
      error={error}
      action={
        resolved
          ? {
              label: t('transfer.transfer'),
              confirmTitle: t('transfer.confirmTitle'),
              confirmDescription: t('transfer.confirmDescription'),
              confirmLabel: t('transfer.transfer'),
              onConfirm: () => {
                if (effectiveTargetId) onTransfer(effectiveTargetId);
              },
              disabled: !effectiveTargetId,
              loading: transferLoading,
            }
          : undefined
      }
    >
      <UrlResolveField
        label={t('transfer.urlLabel')}
        buttonLabel={t('transfer.resolve')}
        onResolve={onResolve}
        loading={loading}
      />
      {resolved && (
        <>
          {currentAccountName ? (
            <p className="text-body">{t('transfer.currentAccount', { name: currentAccountName })}</p>
          ) : null}
          <AccountPicker
            label={t('transfer.targetAccount')}
            searchTerm={searchInput}
            onSearch={setSearchInput}
            results={options}
            loading={searchLoading}
            selectedId={targetAccountId}
            onSelect={setTargetAccountId}
            errorText={denied && options.length === 0 ? t('transfer.accountSearchDenied') : undefined}
          />
          {denied && (
            <>
              <UrlResolveField
                label={t('transfer.targetOwnerUrlLabel')}
                buttonLabel={t('transfer.resolve')}
                onResolve={url => {
                  setTargetAccountId(undefined);
                  resolveOwnerByUrl(url);
                }}
                loading={ownerLoading}
              />
              {ownerError && <p role="alert">{tApp(ownerError)}</p>}
            </>
          )}
        </>
      )}
    </TransferOperationCard>
  );
}
