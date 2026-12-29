import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every file that renders dialog, alert-dialog or sheet content either marks its submit button with
// `dialogSubmitMarker`, or is listed here: with the file that renders its submit button, or with the
// reason why it has none.

const SUBMIT_IN_CHILD: Record<string, string> = {
  'src/crd/components/callout/CalloutDetailDialog.tsx': 'src/crd/components/callout/CalloutFormFillIn.tsx',
  'src/crd/components/common/MessageDialog.tsx': 'src/crd/components/common/MessageComposer.tsx',
  'src/crd/components/common/ShareDialog.tsx': 'src/main/crdPages/space/callout/CalloutShareOnAlkemioForm.tsx',
  'src/crd/components/innovationHub/AddHubResourceDialog.tsx':
    'src/main/crdPages/innovationHub/dialogs/AddHubResourceByUrlForm.tsx',
  'src/crd/components/space/timeline/TimelineDialog.tsx': 'src/crd/components/space/timeline/EventForm.tsx',
  'src/main/crdPages/topLevelPages/organizationPages/form/CreateOrganizationDialog.tsx':
    'src/crd/components/admin/organizations/OrganizationForm.tsx',
};

const READ_ONLY = 'shows information; its buttons only close it, open something else or act on one item';
const PICKER = 'choosing a row, card or option is the action';
const EDITOR = 'full-screen editor or call';
const LIVE_SETTINGS = 'every change applies at once';
const LINK = 'its main button only navigates or reloads';

const NO_SUBMIT: Record<string, string> = {
  'src/crd/components/admin/licensePlans/AccountLicensePlansDialog.tsx': LIVE_SETTINGS,
  'src/crd/components/admin/users/EmailChangeHistoryDialog.tsx': READ_ONLY,
  'src/crd/components/call/CallOverlay.tsx': EDITOR,
  'src/crd/components/callout/CalloutFormResponseDialog.tsx': READ_ONLY,
  'src/crd/components/callout/ContributorCollection/ContributorCollection.tsx': READ_ONLY,
  'src/crd/components/callout/PostIndexDialog.tsx': PICKER,
  'src/crd/components/chat/GuidanceInfoDialog.tsx': READ_ONLY,
  'src/crd/components/chat/SendConfirmationDialog.tsx': READ_ONLY,
  'src/crd/components/comment/MessageAttachments.tsx': READ_ONLY,
  'src/crd/components/common/HelpDialog.tsx': READ_ONLY,
  'src/crd/components/community/ApplicationSubmittedDialog.tsx': READ_ONLY,
  'src/crd/components/community/PreApplicationDialog.tsx': LINK,
  'src/crd/components/community/PreJoinParentDialog.tsx': LINK,
  'src/crd/components/contribution/CalloutResponseEditorState.tsx': READ_ONLY,
  'src/crd/components/contributor/ContributorPreviewSheet.tsx': READ_ONLY,
  'src/crd/components/dashboard/ActivityDialog.tsx': READ_ONLY,
  'src/crd/components/dashboard/MyMemberships/MyMembershipsPanel.tsx': READ_ONLY,
  'src/crd/components/dashboard/PendingMembershipsListDialog.tsx': PICKER,
  'src/crd/components/dashboard/TipsAndTricksDialog.tsx': READ_ONLY,
  'src/crd/components/error/CrdErrorDialog.tsx': LINK,
  'src/crd/components/error/CrdRedirectDialog.tsx': LINK,
  'src/crd/components/memo/MemoEditorShell.tsx': EDITOR,
  'src/crd/components/notifications/NotificationsPanel.tsx': READ_ONLY,
  'src/crd/components/space/CommunityGuidelinesBlock.tsx': READ_ONLY,
  'src/crd/components/space/CommunityUpdatesDialog.tsx': READ_ONLY,
  'src/crd/components/space/SpaceAboutDialog.tsx': READ_ONLY,
  'src/crd/components/space/SubspaceCommunityDialog.tsx': READ_ONLY,
  'src/crd/components/space/SubspaceFlowTabs.tsx': PICKER,
  'src/crd/components/space/settings/AddCommunityMemberDialog.tsx': PICKER,
  'src/crd/components/space/settings/MembershipDetailDialog.tsx': READ_ONLY,
  'src/crd/components/space/settings/PhasePostTemplateDialog.tsx': PICKER,
  'src/crd/components/templates/TemplatePicker.tsx': PICKER,
  'src/crd/components/templates/TemplatePreviewDialog.tsx': READ_ONLY,
  'src/crd/components/user/settings/DeleteAccountBlockedDialog.tsx': LINK,
  'src/crd/components/user/settings/McpApiKeyRevealPanel.tsx': READ_ONLY,
  'src/crd/components/whiteboard/PreviewSettingsDialog.tsx': PICKER,
  'src/crd/components/whiteboard/WhiteboardEditorShell.tsx': EDITOR,
  'src/crd/components/whiteboard/WhiteboardSaveStatus.tsx': READ_ONLY,
  'src/crd/forms/callout/FormSettingsDialog.tsx': LIVE_SETTINGS,
  'src/crd/forms/callout/PollSettingsDialog.tsx': LIVE_SETTINGS,
  'src/crd/layouts/Footer.tsx': PICKER,
  'src/main/assistant/AssistantDialog.tsx': 'a chat, whose message box handles the key itself',
  'src/main/assistant/AssistantSettingsDialog.tsx': LIVE_SETTINGS,
  'src/main/crdPages/space/callout/CalloutEditConnector.tsx': 'loading state of the edit form',
  'src/main/crdPages/space/callout/CalloutFramingFormConnector.tsx': READ_ONLY,
  'src/main/crdPages/space/callout/TaskBoardDialog.tsx': READ_ONLY,
  'src/main/crdPages/space/dialogs/SubspacesDialogConnector.tsx': READ_ONLY,
  'src/main/crdPages/subspace/dialogs/CrdSubspaceIndexDialogConnector.tsx': PICKER,
  'src/main/crdPages/whiteboard/CrdWhiteboardDialog.tsx': READ_ONLY,
};

const DIALOG_CONTENT =
  /<(Dialog|AlertDialog|Sheet)(Primitive\.)?Content(Raw)?\b|from '@radix-ui\/react-(alert-)?dialog'/;

const read = (file: string) => readFileSync(file, 'utf8');
const isMarked = (file: string) => read(file).includes('{...dialogSubmitMarker}');

const dialogFiles = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .map(file => `src/${file.replaceAll('\\', '/')}`)
  .filter(file => file.endsWith('.tsx') && !file.endsWith('.test.tsx') && !file.startsWith('src/crd/primitives/'))
  .filter(file => DIALOG_CONTENT.test(read(file)));

const listed = [...Object.keys(SUBMIT_IN_CHILD), ...Object.keys(NO_SUBMIT)];

describe('the submit button of every dialog', () => {
  test('is marked, or the dialog is listed above', () => {
    expect(dialogFiles.filter(file => !isMarked(file) && !listed.includes(file))).toEqual([]);
  });

  test('is marked in the child file that renders it', () => {
    expect(Object.values(SUBMIT_IN_CHILD).filter(file => !isMarked(file))).toEqual([]);
  });

  test('is not marked in a listed file, and every listed file still renders a dialog', () => {
    expect(listed.filter(file => !dialogFiles.includes(file) || isMarked(file))).toEqual([]);
  });
});
