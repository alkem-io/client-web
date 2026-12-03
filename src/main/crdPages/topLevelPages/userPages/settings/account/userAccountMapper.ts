import type { TFunction } from 'i18next';
import { Settings, Trash2 } from 'lucide-react';
import type { AccountTabSummaryFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { LicenseEntitlementType } from '@/core/apollo/generated-v2/legacy-vocabulary';
import type {
  AccountCapacity,
  AccountKebabAction,
  AccountResourceCardItem,
  AccountResourceGroup,
  ContributorAccountViewProps,
} from '@/crd/components/contributor/settings/ContributorAccountView.types';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import type {
  AccountResourceKind,
  ContributorAccountCallbacks,
  ContributorAccountLabels,
} from '../../../contributorAccountMapper';

/** Translator scoped to the contributor-settings namespace. */
export type ContributorSettingsTranslator = TFunction<'crd-contributorSettings'>;

export type { AccountResourceKind };

/** Callbacks resolved at the integration page (CrdUserAccountTab). */
export type UserAccountMapperCallbacks = ContributorAccountCallbacks;

/** The native account the Account tab reads (UserAccountTab.v2.graphql). */
export type UserAccountData = AccountTabSummaryFragment;

type CanCreate = UserAccountData['canCreate'][number];

/**
 * A creation kind's verdicts (canCreate: the privilege AND an available entitlement, with the denial reason
 * PRIVILEGE before ENTITLEMENT). The Create tile shows with the privilege; the entitlement decides whether it opens
 * the dialog or the contact offer.
 */
const verdict = (canCreate: ReadonlyArray<CanCreate>, kind: string) => {
  const entry = canCreate.find(row => row.kind === kind);
  return {
    privileged: Boolean(entry && (entry.allowed || entry.reason === 'ENTITLEMENT')),
    entitled: entry?.allowed ?? false,
  };
};

/**
 * One entitlement's usage and limit. entitlements is null without READ_LICENSE and a null limit or usage has no
 * number (unbounded, or no declared usage source): the capacity is then unavailable, never 0. An absent grant is a
 * real 0 of 0.
 */
const quota = (entitlements: UserAccountData['entitlements'], name: LicenseEntitlementType) => {
  if (!entitlements) return undefined;
  const entry = entitlements.find(row => row.name === name);
  if (!entry) return { usage: 0, limit: 0 };
  return entry.limit === null || entry.limit === undefined || entry.usage === null || entry.usage === undefined
    ? undefined
    : { usage: entry.usage, limit: entry.limit };
};

const singleCapacity = (
  entitlements: UserAccountData['entitlements'],
  name: LicenseEntitlementType,
  isAvailable: boolean
): AccountCapacity | undefined => {
  const q = quota(entitlements, name);
  return q && { ...q, isAvailable };
};

const spacesCapacity = (entitlements: UserAccountData['entitlements'], isAvailable: boolean) => {
  const free = quota(entitlements, LicenseEntitlementType.AccountSpaceFree);
  const plus = quota(entitlements, LicenseEntitlementType.AccountSpacePlus);
  const premium = quota(entitlements, LicenseEntitlementType.AccountSpacePremium);
  if (!free || !plus || !premium) return undefined;
  return {
    usage: free.usage + plus.usage + premium.usage,
    limit: free.limit + plus.limit + premium.limit,
    isAvailable,
    perPlan: { free, plus, premium },
  } satisfies AccountCapacity;
};

export function mapNativeAccountToViewProps(
  account: UserAccountData | undefined,
  loading: boolean,
  labels: ContributorAccountLabels,
  callbacks: UserAccountMapperCallbacks
): ContributorAccountViewProps {
  const canCreate = account?.canCreate ?? [];
  const entitlements = account?.entitlements ?? null;
  const space = verdict(canCreate, 'space');
  const vc = verdict(canCreate, 'vc');
  const pack = verdict(canCreate, 'pack');
  const hub = verdict(canCreate, 'homepage');

  const kebab = (
    kind: AccountResourceKind,
    id: string,
    displayName: string,
    href: string,
    canDelete: boolean
  ): AccountKebabAction[] => [
    ...(kind === 'innovationHub' && href
      ? [
          {
            kind: 'manage' as const,
            label: labels.actions.manage,
            icon: Settings,
            onClick: () => callbacks.onManage(kind, id, href),
          },
        ]
      : []),
    ...(canDelete
      ? [
          {
            kind: 'delete' as const,
            label: labels.actions.delete,
            icon: Trash2,
            onClick: () => callbacks.onDelete(kind, id, displayName),
          },
        ]
      : []),
  ];
  const item = (
    kind: AccountResourceKind,
    resource: { id: string; can: { delete: boolean }; about: { displayName?: string | null } },
    href: string,
    description: string | null | undefined,
    imageUrl: string | undefined
  ): AccountResourceCardItem => {
    const displayName = resource.about.displayName ?? '';
    return {
      id: resource.id,
      displayName,
      description: description ?? undefined,
      avatarUrl: imageUrl,
      color: pickColorFromId(resource.id),
      href,
      actions: kebab(kind, resource.id, displayName, href, resource.can.delete),
    };
  };
  const hosted = account?.hosted;

  const groups: AccountResourceGroup[] = [
    {
      groupId: 'spaces',
      title: labels.spaces.title,
      canCreate: space.privileged,
      isEntitled: space.entitled,
      onCreate: callbacks.onCreateSpace,
      capacity: account ? spacesCapacity(entitlements, space.privileged) : undefined,
      items: (hosted?.spaces ?? []).map(s =>
        item('space', s, s.url ?? '', s.about.tagline, aboutImage(s.about, 'card')?.uri)
      ),
    },
    {
      groupId: 'virtualContributors',
      title: labels.virtualContributors.title,
      // TEMP: VCs disabled (#10398) — restore: canCreate: vc.privileged, and drop createPaused
      canCreate: false,
      createPaused: vc.privileged,
      isEntitled: vc.entitled,
      onCreate: callbacks.onCreateVc,
      capacity: account
        ? singleCapacity(entitlements, LicenseEntitlementType.AccountVirtualContributor, vc.privileged)
        : undefined,
      items: (hosted?.agents ?? []).map(agent =>
        item(
          'virtualContributor',
          agent,
          agent.url ?? '',
          agent.about.tagline || agent.about.description,
          aboutImage(agent.about, 'avatar')?.uri
        )
      ),
    },
    {
      groupId: 'innovationPacks',
      title: labels.innovationPacks.title,
      canCreate: pack.privileged,
      isEntitled: pack.entitled,
      onCreate: callbacks.onCreateInnovationPack,
      capacity: account
        ? singleCapacity(entitlements, LicenseEntitlementType.AccountInnovationPack, pack.privileged)
        : undefined,
      items: (hosted?.packs ?? []).map(p =>
        item('innovationPack', p, p.url ?? '', p.about.description, aboutImage(p.about, 'avatar')?.uri)
      ),
    },
    {
      groupId: 'innovationHubs',
      title: labels.innovationHubs.title,
      canCreate: hub.privileged,
      isEntitled: hub.entitled,
      onCreate: callbacks.onCreateInnovationHub,
      capacity: account
        ? singleCapacity(entitlements, LicenseEntitlementType.AccountInnovationHub, hub.privileged)
        : undefined,
      // The card opens the hub's settings (`/hub/<handle>/settings`): its public home may redirect to a subdomain
      // that is not configured yet.
      items: (hosted?.homepages ?? []).map(h =>
        item(
          'innovationHub',
          h,
          h.url ? `${h.url}/settings` : '',
          h.about.description,
          aboutImage(h.about, 'banner')?.uri
        )
      ),
    },
  ];
  return { groups, loading };
}

export function mapUserAccountToViewProps(
  account: UserAccountData | undefined,
  loading: boolean,
  t: ContributorSettingsTranslator,
  callbacks: UserAccountMapperCallbacks
): ContributorAccountViewProps {
  return mapNativeAccountToViewProps(
    account,
    loading,
    {
      spaces: { title: t('user.account.spaces.title') },
      virtualContributors: { title: t('user.account.virtualContributors.title') },
      innovationPacks: { title: t('user.account.innovationPacks.title') },
      innovationHubs: { title: t('user.account.innovationHubs.title') },
      actions: { manage: t('user.account.actions.manage'), delete: t('user.account.actions.delete') },
    },
    callbacks
  );
}
