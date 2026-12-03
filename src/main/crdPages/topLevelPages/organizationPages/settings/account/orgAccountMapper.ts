import type { TFunction } from 'i18next';
import type { ContributorAccountViewProps } from '@/crd/components/contributor/settings/ContributorAccountView.types';
import type {
  AccountResourceKind,
  ContributorAccountCallbacks,
} from '@/main/crdPages/topLevelPages/contributorAccountMapper';
import {
  mapNativeAccountToViewProps,
  type UserAccountData,
} from '../../../userPages/settings/account/userAccountMapper';

export type ContributorSettingsTranslator = TFunction<'crd-contributorSettings'>;

export type { AccountResourceKind };

/** Callbacks resolved at the integration page (CrdOrgAccountTab). */
export type OrgAccountMapperCallbacks = ContributorAccountCallbacks;

export function mapOrgAccountToViewProps(
  account: UserAccountData | undefined,
  loading: boolean,
  t: ContributorSettingsTranslator,
  callbacks: OrgAccountMapperCallbacks
): ContributorAccountViewProps {
  return mapNativeAccountToViewProps(
    account,
    loading,
    {
      spaces: { title: t('org.account.spaces.title') },
      virtualContributors: { title: t('org.account.virtualContributors.title') },
      innovationPacks: { title: t('org.account.innovationPacks.title') },
      innovationHubs: { title: t('org.account.innovationHubs.title') },
      actions: { manage: t('org.account.actions.manage'), delete: t('org.account.actions.delete') },
    },
    callbacks
  );
}
