import { Building2 } from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import {
  AuthorizationPrivilege,
  OrganizationVerificationEnum,
  type RoleName,
} from '@/core/apollo/generated/graphql-schema';
import {
  type OrganizationProfileSpaceFragment,
  RequestDirection,
  RequestState,
  VerificationState,
} from '@/core/apollo/generated-v2/graphql-schema';
import useNavigate from '@/core/routing/useNavigate';
import { usePageTitle } from '@/core/routing/usePageTitle';
import type { BreadcrumbTrailItem } from '@/crd/components/common/BreadcrumbsTrail';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import type { ProfileResourceTab } from '@/crd/components/common/ProfileResourceTabStrip';
import { OrganizationAssociateAction } from '@/crd/components/organization/OrganizationAssociateAction';
import { OrganizationPublicProfileView } from '@/crd/components/organization/OrganizationPublicProfileView';
import { OrgInvitationDetailDialog } from '@/crd/components/organization/OrgInvitationDetailDialog';
import { SpaceGridCard } from '@/crd/components/user/SpaceGridCard';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { RoleType } from '@/domain/community/user/constants/RoleType';
import useFilteredMemberships from '@/domain/community/user/hooks/useFilteredMemberships';
import { MetricType } from '@/domain/platform/metrics/MetricType';
import getMetricCount from '@/domain/platform/metrics/utils/getMetricCount';
import { CrdNotFoundView } from '@/main/crdPages/error/CrdNotFoundView';
import { MembershipCardConnector } from '@/main/crdPages/topLevelPages/common/MembershipCardConnector';
import {
  buildTagsetGroups,
  mapAccountHostedResources,
  normaliseReferences,
} from '@/main/crdPages/topLevelPages/common/profileMapperHelpers';
import useResourceTabs from '@/main/crdPages/topLevelPages/common/useResourceTabs';
import { useSendMessageToOrganizationHandler } from '@/main/crdPages/topLevelPages/common/useSendMessageHandler';
import { buildLoginUrl, buildSignUpUrl } from '@/main/routing/urlBuilders';
import { useSetBreadcrumbs } from '@/main/ui/breadcrumbs/BreadcrumbsContext';
import { OrgApplyDialogConnector } from './OrgApplyDialogConnector';
import { mapAssociates, offeredRoleLabelKey, orgSettingsHref } from './organizationProfileMapper';
import { useCrdOrganizationProfilePageData } from './useCrdOrganizationProfilePageData';
import { useOrganizationAssociateAction } from './useOrganizationAssociateAction';
import { useOrgInvitationResponse } from './useOrgInvitationResponse';

type OrganizationGuestResourcesNoticeProps = {
  organizationName: string;
  signUpHref: string;
};

/**
 * The organization display name is controlled by its admins, and interpolation
 * escaping is off globally, so without per-call escaping any markup in the name
 * would be parsed as Trans component tags. Escaping the value and unescaping the
 * resulting text nodes renders the name strictly as literal text.
 */
export const OrganizationGuestResourcesNotice = ({
  organizationName,
  signUpHref,
}: OrganizationGuestResourcesNoticeProps) => {
  const { t } = useTranslation('crd-profilePages');
  return (
    <p className="text-body text-muted-foreground mb-4">
      <Trans
        t={t}
        i18nKey="orgProfile.guestResourcesNotice"
        values={{ organization: organizationName }}
        tOptions={{ interpolation: { escapeValue: true } }}
        shouldUnescape={true}
        components={{
          signUp: (
            // biome-ignore lint/a11y/useAnchorContent: content is injected by Trans
            <a
              href={signUpHref}
              className="text-primary underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            />
          ),
        }}
      />
    </p>
  );
};

type GuestNoticeInput = {
  organization: { profile?: { displayName?: string; url?: string } } | undefined;
  isAuthenticated: boolean;
  loadingMe: boolean;
};

/**
 * Driven by auth state and the organization's identity only, never by the
 * resource data: once the organization is known a guest always sees it, so it
 * never reveals whether the organization hosts anything. Withheld while the
 * organization loads, so the name and the sign-up return URL are never blank.
 */
export const buildOrganizationGuestNotice = ({ organization, isAuthenticated, loadingMe }: GuestNoticeInput) =>
  organization && !loadingMe && !isAuthenticated ? (
    <OrganizationGuestResourcesNotice
      organizationName={organization.profile?.displayName ?? ''}
      signUpHref={buildSignUpUrl(organization.profile?.url)}
    />
  ) : undefined;

export const CrdOrganizationProfilePage = () => {
  const { t } = useTranslation('crd-profilePages');
  const navigate = useNavigate();
  const {
    org,
    organization,
    provided,
    isAuthenticated,
    loadingMe,
    accountResources,
    loading,
    refreshOrganization,
    references,
    unavailable,
    canReadUsers,
  } = useCrdOrganizationProfilePageData();
  const name = org?.about.displayName ?? '';
  const url = org?.url ?? undefined;
  const avatar = aboutImage(org?.about, 'avatar')?.uri;
  usePageTitle(name);
  const { onSendMessage } = useSendMessageToOrganizationHandler({ recipientOrganizationId: org?.id });

  const [applyDialogOpen, setApplyDialogOpen] = useState(false);
  const [invitationDialogOpen, setInvitationDialogOpen] = useState(false);
  // Keyed to the organization: the `:organizationNameId/*` route element is
  // reused across organizations, so a plain boolean would carry "pending" onto
  // the next organization's profile (e.g. via the pending-memberships dialog).
  const [applicationJustSubmittedFor, setApplicationJustSubmittedFor] = useState<string | null>(null);

  const associateAction = useOrganizationAssociateAction({
    organization: org?.id,
    status: org?.membership?.status,
    can: org?.can,
    isAuthenticated,
    onJoined: refreshOrganization,
  });
  const request = org?.membership?.request;
  const pendingInvitation =
    request?.state === RequestState.Invited && request.direction === RequestDirection.Inbound ? request : undefined;
  const invitationResponse = useOrgInvitationResponse(() => setInvitationDialogOpen(false), pendingInvitation?.id);

  const [leadItems, memberItems] = useFilteredMemberships(provided.contributions ?? [], [RoleType.Lead]);

  const { hostedVirtualContributors, hostedInnovationPacks, hostedInnovationHubs } = mapAccountHostedResources(
    accountResources,
    t('orgProfile.vcType')
  );
  const hasOtherResources =
    hostedVirtualContributors.length > 0 || hostedInnovationPacks.length > 0 || hostedInnovationHubs.length > 0;

  const tabs: ProfileResourceTab[] = [
    ...((org?.spacesLed ?? leadItems).length > 0
      ? [{ key: 'leading' as const, label: t('orgProfile.tabs.leading') }]
      : []),
    { key: 'memberOf', label: t('orgProfile.tabs.memberOf') },
    ...(hasOtherResources ? [{ key: 'otherResources' as const, label: t('orgProfile.tabs.otherResources') }] : []),
  ];
  const { activeTab, onSelectTab } = useResourceTabs(
    tabs.map(tab => tab.key),
    org?.id
  );

  const breadcrumbItems: BreadcrumbTrailItem[] = name ? [{ label: name, icon: Building2 }] : [];
  useSetBreadcrumbs(breadcrumbItems);

  if (unavailable) return <ContentUnavailable />;
  if (!loading.context && !org) return <CrdNotFoundView />;

  const id = org?.id ?? '';
  const color = pickColorFromId(id);
  const profile = org?.about;
  const address = profile?.location as { city?: string; country?: string } | undefined;

  const city = address?.city?.trim() ?? '';
  const country = address?.country?.trim() ?? '';
  const location =
    city && country
      ? t('common.locationFormat', { city, country })
      : city
        ? t('common.locationCityOnly', { city })
        : country
          ? t('common.locationCountryOnly', { country })
          : null;

  // The native face's fields when it serves them (RF3), else the restored OrganizationInfo read.
  const verified =
    org?.verification !== undefined
      ? org.verification === VerificationState.Verified
      : organization?.verification.status === OrganizationVerificationEnum.VerifiedManualAttestation;
  const settingsHref = orgSettingsHref(
    {
      canEdit: org?.can.privileges.includes(AuthorizationPrivilege.Update) ?? false,
      canManageCommunityAsSupport:
        org?.can.privileges.includes(AuthorizationPrivilege.PlatformSupportOrgMembership) ?? false,
    },
    url
  );

  const associatesCount = org?.associateCount ?? getMetricCount(organization?.metrics ?? [], MetricType.Associate);

  const tagsets = buildTagsetGroups([
    { key: 'keywords', name: t('orgProfile.sidebar.tagsetKeywords'), tags: org?.tags ?? [] },
    {
      key: 'capabilities',
      name: t('orgProfile.sidebar.tagsetCapabilities'),
      tags: org?.capabilities ?? provided.capabilities,
    },
  ]);
  const associatesGrid = mapAssociates(
    org?.associates
      ? org.associates.flatMap(actor =>
          actor.url
            ? [
                {
                  id: actor.id,
                  displayName: actor.about.displayName ?? '',
                  avatar: aboutImage(actor.about, 'avatar')?.uri,
                  url: actor.url,
                },
              ]
            : []
        )
      : provided.associates.map(a => ({
          id: a.id,
          displayName: a.displayName,
          avatar: a.avatar,
          url: a.url,
        }))
  );
  // Native references, with the restored read's website and contact references while the native face omits them.
  const pageReferences = org?.website
    ? references
    : [...references, ...provided.references.filter(reference => !references.some(own => own.uri === reference.uri))];

  const spaceCard = (space: OrganizationProfileSpaceFragment) =>
    space.url && (
      <SpaceGridCard
        key={space.id}
        space={{
          id: space.id,
          title: space.about.displayName ?? '',
          description: space.about.tagline ?? null,
          href: space.url,
          imageUrl: aboutImage(space.about, 'card')?.uri,
          color: pickColorFromId(space.id),
          isPrivate: !space.isContentPublic,
        }}
        labels={{
          privacyPrivate: t('common.spacePrivacy.private'),
          privacyPublic: t('common.spacePrivacy.public'),
        }}
      />
    );

  const leadSpaces = org?.spacesLed
    ? org.spacesLed.map(spaceCard)
    : leadItems.map(item => <MembershipCardConnector key={item.id} contribution={item} />);
  const memberOf = org?.spacesMemberOf
    ? org.spacesMemberOf.map(spaceCard)
    : memberItems.map(item => <MembershipCardConnector key={item.id} contribution={item} />);

  const applicationJustSubmitted = applicationJustSubmittedFor !== null && applicationJustSubmittedFor === id;
  const displayedAction = applicationJustSubmitted ? 'pending-application' : associateAction.action;
  const inviterName = pendingInvitation?.createdBy?.about?.displayName;
  const form = org?.applicationForm as
    | { questions: { question: string; required: boolean; max_length: number; sort_order: number }[] }
    | null
    | undefined;
  const guestNotice = buildOrganizationGuestNotice({
    organization: org && { profile: { displayName: name, url } },
    isAuthenticated,
    loadingMe,
  });

  return (
    <OrganizationPublicProfileView
      hero={{
        avatarImageUrl: avatar ?? null,
        color,
        displayName: name,
        tagline: profile?.tagline?.trim() || null,
        location,
        verified,
        settingsHref,
        onSendMessage: isAuthenticated ? onSendMessage : null,
        associateAction: (
          <OrganizationAssociateAction
            action={displayedAction}
            helperText={displayedAction === 'join' && org?.can.join ? t('orgProfile.associate.joinCaption') : undefined}
            loading={associateAction.joining || (displayedAction === 'respond' && !pendingInvitation)}
            onJoin={associateAction.onJoin}
            onApply={() => setApplyDialogOpen(true)}
            onRespond={() => setInvitationDialogOpen(true)}
            onLogin={() => navigate(buildLoginUrl(url))}
          />
        ),
      }}
      sidebar={{
        bio: profile?.description ?? null,
        tagsets,
        references: normaliseReferences(pageReferences),
        associates: {
          associates: associatesGrid,
          totalCount: associatesCount,
          canReadUsers: canReadUsers || provided.permissions.canReadUsers,
        },
        labels: {
          bioTitle: t('orgProfile.sidebar.bioTitle'),
          bioEmpty: t('orgProfile.sidebar.bioEmpty'),
          referencesTitle: t('orgProfile.sidebar.referencesTitle'),
          associatesTitle: count => t('orgProfile.sidebar.associatesCount', { count }),
          associatesSignInCta: t('associates-view.sign-in', { ns: 'crd-common' }),
          associatesShowMore: count => t('associates-view.more', { ns: 'crd-common', count }),
          associatesShowLess: t('associates-view.less', { ns: 'crd-common' }),
          socialLinksTitle: t('orgProfile.sidebar.socialLinksTitle'),
        },
      }}
      tabStrip={{
        tabs,
        activeTab,
        onSelectTab,
        ariaLabel: t('common.resourceTabsAriaLabel'),
      }}
      rightColumn={{
        activeTab,
        hostedVirtualContributors,
        hostedInnovationPacks,
        hostedInnovationHubs,
        leadSpaces,
        memberOf,
        labels: {
          virtualContributorsSubsection: t('orgProfile.sections.virtualContributorsSubsection'),
          templatePacksSubsection: t('common.innovation-packs', { ns: 'crd-common' }),
          customHomepagesSubsection: t('common.customHomepages', { ns: 'crd-common' }),
          spacesLeading: t('orgProfile.sections.spacesLeading'),
          memberOf: t('orgProfile.sections.memberOf'),
          emptyMembership: t('pages.user-profile.communities.noMembership', { ns: 'crd-common' }),
        },
      }}
      loading={{
        hero: loading.context,
        sidebar: loading.context,
        // Native sections wait on the native face; the restored sections on their own reads.
        hostedResources: org?.hosted ? loading.context : loading.account,
        memberships: org?.spacesLed ? loading.context : loading.provider,
      }}
      loadingLabels={{
        hero: t('common.loading.hero'),
        sidebar: t('common.loading.sidebar'),
        hostedResources: t('common.loading.hostedResources'),
        memberships: t('common.loading.memberships'),
      }}
      guestNotice={guestNotice}
    >
      {org && (
        <OrgApplyDialogConnector
          open={applyDialogOpen}
          onOpenChange={setApplyDialogOpen}
          organizationName={name}
          organization={id}
          actor={associateAction.actor}
          applicationForm={
            form && {
              questions: form.questions.map(question => ({
                question: question.question,
                required: question.required,
                maxLength: question.max_length,
                sortOrder: question.sort_order,
              })),
            }
          }
          onSubmitted={() => {
            setApplicationJustSubmittedFor(id);
            refreshOrganization();
          }}
        />
      )}
      {pendingInvitation && (
        <OrgInvitationDetailDialog
          open={invitationDialogOpen}
          onOpenChange={open => {
            setInvitationDialogOpen(open);
            if (!open) invitationResponse.clearWithheldNotice();
          }}
          organizationName={name}
          organizationAvatarUrl={avatar}
          organizationColor={color}
          offeredRoleLabel={t(
            `orgProfile.invitationDialog.offeredRole.${offeredRoleLabelKey(pendingInvitation.roles.map(role => role.toUpperCase() as RoleName))}`
          )}
          invitedByLabel={inviterName ? t('orgProfile.invitationDialog.invitedBy', { name: inviterName }) : undefined}
          message={pendingInvitation.message ?? undefined}
          onAccept={() => invitationResponse.onAccept(pendingInvitation.id)}
          onDecline={() => invitationResponse.onDecline(pendingInvitation.id)}
          accepting={invitationResponse.accepting}
          declining={invitationResponse.declining}
          withheldNotice={invitationResponse.withheldNotice}
        />
      )}
    </OrganizationPublicProfileView>
  );
};

export default CrdOrganizationProfilePage;
