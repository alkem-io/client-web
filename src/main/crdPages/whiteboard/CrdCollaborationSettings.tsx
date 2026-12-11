import { useTranslation } from 'react-i18next';
import { useUpdateDocumentCollaborationPolicyMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { UpdatePolicy } from '@/core/apollo/generated-v2/graphql-schema';
import { useNotification } from '@/core/ui/notifications/useNotification';
import type { Identifiable } from '@/core/utils/Identifiable';
import { WhiteboardCollabSettings } from '@/crd/components/whiteboard/WhiteboardCollabSettings';

type CrdCollaborationSettingsProps = {
  element:
    | (Identifiable & {
        createdBy?: {
          profile?: {
            displayName: string;
            url?: string;
            avatar?: { uri: string };
          };
        };
      })
    | undefined;
  elementType: 'whiteboard' | 'memo';
  documentOwner?: { about?: { displayName?: string | null } | null; url?: string | null } | null;
  updatePolicy?: UpdatePolicy;
  guestAccessEnabled?: boolean;
};

const OPTIONS_ORDER = [UpdatePolicy.Contributors, UpdatePolicy.Admins, UpdatePolicy.Owner];

export function CrdCollaborationSettings({
  element,
  elementType,
  documentOwner,
  updatePolicy,
  guestAccessEnabled,
}: CrdCollaborationSettingsProps) {
  const { t } = useTranslation();
  const notify = useNotification();
  const [updateDocument, { loading: updating }] = useUpdateDocumentCollaborationPolicyMutation();
  const handleChange = async (next: string) => {
    const policy = OPTIONS_ORDER.find(option => option === next);
    if (!element || !policy) return;
    try {
      await updateDocument({ variables: { id: element.id, policy } });
    } catch {
      notify(t('apollo.errors.generic'), 'error');
    }
  };

  const elementName = t(`common.${elementType}`);
  const legacyOwner = element?.createdBy?.profile;
  const ownerName = documentOwner?.about?.displayName;
  const owner = ownerName
    ? { displayName: ownerName, url: documentOwner?.url ?? undefined }
    : legacyOwner && { displayName: legacyOwner.displayName, avatarUrl: legacyOwner.avatar?.uri, url: legacyOwner.url };

  const options = OPTIONS_ORDER.map(option => ({
    value: option,
    label: t(`components.shareSettings.editableBy.options.${option}` as const, { elementName }),
  }));

  return (
    <WhiteboardCollabSettings
      title={t('common.Settings')}
      description={t('components.shareSettings.description', { elementName })}
      ownedByLabel={t('components.shareSettings.ownedBy.title', { elementName })}
      owner={owner}
      editableByLabel={t('components.shareSettings.editableBy.title', { elementName })}
      options={options}
      value={updatePolicy}
      onChange={handleChange}
      disabled={!updatePolicy || updating}
      warningMessage={guestAccessEnabled ? t('components.shareSettings.guestAccessWarning') : undefined}
    />
  );
}
