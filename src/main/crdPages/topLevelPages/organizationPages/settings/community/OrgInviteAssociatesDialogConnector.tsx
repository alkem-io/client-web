import { useEffect, useState, useTransition } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useInviteToSpaceCommunityMutation,
  useSpaceCommunityCandidatesQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { CandidateEntry } from '@/core/apollo/generated-v2/graphql-schema';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import {
  type InvitationResult,
  InviteMembersDialog,
  type InviteRole,
} from '@/crd/components/community/InviteMembersDialog';
import type { ContributorSelectorInvitee, ContributorSelectorUserResult } from '@/crd/forms/ContributorSelector';
import emailParser from '@/domain/community/inviteContributors/components/FormikContributorsSelectorField/emailParser';
import { useConfig } from '@/domain/platform/config/useConfig';
import { toSpaceCommunityCandidate } from '@/domain/spaceAdmin/SpaceAdminCommunity/native/spaceCommunityNative';
import { isValidEmail, mapInviteOutcomes } from '@/main/crdPages/space/dialogs/InviteMembersDialogConnector';
import { isSelfTargetRefusal, SELF_TARGET_REFUSAL_MESSAGE_KEY } from './selfTargetRefusal';

export type OrgInviteAssociatesDialogConnectorProps = {
  open: boolean;
  onClose: () => void;
  organizationId: string;
  organizationName: string;
  onSent: () => void;
};

const ROLE_TO_NAME: Record<Extract<InviteRole, 'Associate' | 'Admin' | 'Owner'>, string> = {
  Associate: 'associate',
  Admin: 'admin',
  Owner: 'owner',
};

const SEARCH_DEBOUNCE_MS = 300;

export function OrgInviteAssociatesDialogConnector({
  open,
  onClose,
  organizationId,
  organizationName,
  onSent,
}: OrgInviteAssociatesDialogConnectorProps) {
  const { t } = useTranslation('crd-community');
  const { i18n } = useTranslation();
  const { t: tCommon } = useTranslation('crd-common');
  const notify = useNotification();
  const serverErrorMessage = useServerErrorMessage();

  const { language: languageConfig } = useConfig();
  const eligibleLanguages = (languageConfig?.eligible ?? []).map(code => ({
    code,
    // biome-ignore lint/suspicious/noExplicitAny: dynamic key — code is an eligible language code from server config
    label: String((i18n as any).t(`languages.${code}`)),
  }));

  const [selectedContributors, setSelectedContributors] = useState<ContributorSelectorInvitee[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [welcomeMessage, setWelcomeMessage] = useState('');
  const [extraRoles, setExtraRoles] = useState<InviteRole[]>(['Associate']);
  const [suggestedLanguage, setSuggestedLanguage] = useState<string | undefined>(undefined);
  const [results, setResults] = useState<InvitationResult[] | undefined>(undefined);
  const [isSending, startTransition] = useTransition();

  useEffect(() => {
    const handle = window.setTimeout(() => setDebouncedQuery(searchQuery), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [searchQuery]);

  useEffect(() => {
    if (open) {
      setWelcomeMessage(t('inviteMembers.dialog.associates.defaultWelcomeMessage', { organizationName }));
    }
  }, [open, organizationName, t]);

  const trimmedQuery = debouncedQuery.trim();
  const candidates = useSpaceCommunityCandidatesQuery({
    variables: {
      space: organizationId,
      role: 'associate',
      entry: CandidateEntry.Invite,
      actorType: 'user',
      terms: trimmedQuery || undefined,
      first: 20,
    },
    skip: !open || !organizationId,
  });
  const page = candidates.data?.candidates;
  const hasMore = page?.pageInfo.hasNextPage ?? false;
  const fetchMore = () => {
    const after = page?.pageInfo.endCursor;
    if (!hasMore || !after) return;
    void candidates
      .fetchMore({
        variables: { after },
        updateQuery: (previous, { fetchMoreResult }) => ({
          candidates: {
            ...fetchMoreResult.candidates,
            edges: [...previous.candidates.edges, ...fetchMoreResult.candidates.edges],
          },
        }),
      })
      .catch(error => notify(serverErrorMessage(error, t('inviteMembers.errors.networkFailure')), 'error'));
  };
  const selectedIds = new Set(selectedContributors.flatMap(c => (c.kind === 'user' ? [c.userId] : [])));
  const searchResults: ContributorSelectorUserResult[] = (page?.edges ?? [])
    .map(edge => toSpaceCommunityCandidate(edge.node))
    .filter(candidate => !selectedIds.has(candidate.id))
    .map(candidate => ({
      userId: candidate.id,
      displayName: candidate.displayName,
      avatarUrl: candidate.avatarUrl,
      location: candidate.location,
    }));

  const [runInvite] = useInviteToSpaceCommunityMutation();

  const handleSelectUser = (id: string) => {
    const row = searchResults.find(r => r.userId === id);
    if (!row) return;
    setSelectedContributors(prev => [
      ...prev,
      { kind: 'user', userId: row.userId, displayName: row.displayName, avatarUrl: row.avatarUrl },
    ]);
    setSearchQuery('');
  };
  const handleAddEmails = (rawText: string) => {
    const parsed = emailParser(rawText);
    if (parsed.length === 0) return;

    const existingEmails = new Set(
      selectedContributors
        .filter(c => c.kind === 'email')
        .map(c => (c as { kind: 'email'; email: string }).email.toLowerCase())
    );

    const additions: ContributorSelectorInvitee[] = [];
    for (const entry of parsed) {
      const email = entry.email.trim();
      if (!email) continue;
      const lowered = email.toLowerCase();
      if (existingEmails.has(lowered)) {
        additions.push({ kind: 'email', email, validationError: 'duplicate' });
        continue;
      }
      if (!isValidEmail(email)) {
        additions.push({ kind: 'email', email, validationError: 'invalid' });
        continue;
      }
      existingEmails.add(lowered);
      additions.push({ kind: 'email', email });
    }
    if (additions.length > 0) {
      setSelectedContributors(prev => [...prev, ...additions]);
    }
    setSearchQuery('');
  };

  const handleRemoveContributor = (index: number) => {
    setSelectedContributors(prev => prev.filter((_, i) => i !== index));
  };

  const resultOutcomeLabels = {
    sent: t('inviteMembers.results.sent'),
    alreadyInvited: t('inviteMembers.results.alreadyInvited'),
    alreadyMember: t('inviteMembers.results.alreadyAssociate'),
    alreadyHasApplication: t('inviteMembers.results.alreadyHasApplication'),
    parentNotAuthorized: t('inviteMembers.results.parentNotAuthorized'),
    notAcceptingInvitations: t('inviteMembers.results.notAcceptingInvitations'),
    leadLimitReached: t('inviteMembers.results.leadLimitReached'),
    extraRoleLimitReached: t('inviteMembers.results.extraRoleLimitReached'),
    error: t('inviteMembers.results.error'),
  } satisfies Record<InvitationResult['outcome'], string>;

  const handleSend = () => {
    if (!organizationId) return;
    if (!extraRoles.includes('Associate')) return;
    const validInvitees = selectedContributors.filter(
      c => c.kind === 'user' || (c.kind === 'email' && c.validationError === undefined)
    );
    if (validInvitees.length === 0) return;

    const invitedContributorIds: string[] = [];
    const invitedUserEmails: string[] = [];
    for (const invitee of validInvitees) {
      if (invitee.kind === 'user') invitedContributorIds.push(invitee.userId);
      else if (invitee.kind === 'email') invitedUserEmails.push(invitee.email);
    }
    const extraRoleNames = extraRoles.filter((r): r is 'Admin' | 'Owner' => r === 'Admin' || r === 'Owner');

    startTransition(async () => {
      try {
        const { data } = await runInvite({
          variables: {
            space: organizationId,
            input: {
              actors: invitedContributorIds,
              emails: invitedUserEmails,
              message: welcomeMessage,
              roles: ['associate', ...extraRoleNames.map(role => ROLE_TO_NAME[role])],
              language: suggestedLanguage,
            },
          },
        });
        if (!data) throw new Error('invite returned no result');
        setResults(mapInviteOutcomes(validInvitees, data.invite));
        onSent();
      } catch (error) {
        // One message per failure: the specific self-target refusal, else the server's own
        // reason, and the connectivity message only when no server reply came back.
        if (isSelfTargetRefusal(error)) notify(tCommon(SELF_TARGET_REFUSAL_MESSAGE_KEY), 'error');
        else notify(serverErrorMessage(error, t('inviteMembers.errors.networkFailure')), 'error');
      }
    });
  };

  const handleBack = () => {
    setSelectedContributors([]);
    setResults(undefined);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setSelectedContributors([]);
      setSearchQuery('');
      setDebouncedQuery('');
      setWelcomeMessage('');
      setExtraRoles(['Associate']);
      setSuggestedLanguage(undefined);
      setResults(undefined);
      onClose();
    }
  };

  return (
    <InviteMembersDialog
      open={open}
      onOpenChange={handleOpenChange}
      kind="user"
      target="organization"
      spaceName={organizationName || '…'}
      selectedContributors={selectedContributors}
      searchResults={searchResults}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onSelectUser={handleSelectUser}
      onRemoveContributor={handleRemoveContributor}
      searchLoading={candidates.loading}
      hasMoreSearchResults={hasMore}
      onLoadMoreSearchResults={() => fetchMore()}
      onAddEmails={handleAddEmails}
      allowEmailInvites={true}
      availableLanguages={eligibleLanguages}
      suggestedLanguage={suggestedLanguage}
      onSuggestedLanguageChange={setSuggestedLanguage}
      welcomeMessage={welcomeMessage}
      onWelcomeMessageChange={setWelcomeMessage}
      extraRoles={extraRoles}
      onExtraRolesChange={setExtraRoles}
      sending={isSending}
      results={results}
      onSend={handleSend}
      onBack={handleBack}
      labels={{
        title: t('inviteMembers.dialog.associates.title', { organizationName: organizationName || '…' }),
        searchHint: t('inviteMembers.dialog.searchHint'),
        searchPlaceholder: t('inviteMembers.dialog.searchPlaceholder'),
        searchAriaLabel: t('inviteMembers.dialog.searchAriaLabel'),
        noResultsLabel: t('inviteMembers.dialog.associates.noResultsLabel'),
        loadingLabel: t('inviteMembers.dialog.associates.loadingLabel'),
        loadMoreLabel: t('inviteMembers.dialog.loadMoreLabel'),
        removeAriaLabel: (label: string) => t('inviteMembers.dialog.removeAriaLabel', { label }),
        validationErrorLabel: errKind =>
          errKind === 'invalid' ? t('inviteMembers.errors.invalidEmail') : t('inviteMembers.errors.duplicateEmail'),
        welcomeMessageLabel: t('inviteMembers.dialog.welcomeMessageLabel'),
        welcomeMessagePlaceholder: t('inviteMembers.dialog.welcomeMessagePlaceholder'),
        inviteToRoleLabel: t('inviteMembers.dialog.inviteToRoleLabel'),
        rolePopoverHelper: t('inviteMembers.dialog.associates.rolePopoverHelper'),
        rolePopoverAriaLabel: t('inviteMembers.dialog.rolePopoverAriaLabel'),
        roleLabels: {
          Associate: t('inviteMembers.roles.Associate'),
          Admin: t('inviteMembers.roles.Admin'),
          Owner: t('inviteMembers.roles.Owner'),
        },
        sendButtonLabel: t('inviteMembers.dialog.sendButtonLabel'),
        sendingButtonLabel: t('inviteMembers.dialog.sendingButtonLabel'),
        backButtonLabel: t('inviteMembers.dialog.backButtonLabel'),
        closeButtonLabel: t('inviteMembers.dialog.closeButtonLabel'),
        closeAriaLabel: t('inviteMembers.dialog.closeAriaLabel'),
        resultsSummary: (count: number) =>
          t('inviteMembers.dialog.resultsSummary', { count, spaceName: organizationName || '…' }),
        resultOutcomeLabels,
        suggestedLanguageLabel: t('inviteMembers.dialog.suggestedLanguageLabel'),
        suggestedLanguagePlaceholder: t('inviteMembers.dialog.suggestedLanguagePlaceholder'),
        suggestedLanguageNoPreferenceLabel: t('inviteMembers.dialog.suggestedLanguagePlaceholder'),
      }}
    />
  );
}

export default OrgInviteAssociatesDialogConnector;
