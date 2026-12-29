import { type ReactNode, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type NewTabLinks, opensInNewTab } from '@/crd/components/common/MarkdownContent';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { useDialogCloseGuard } from '@/crd/components/dialogs/useDialogCloseGuard';
import { type ShareUser, UserSelector } from '@/crd/forms/UserSelector';
import { dialogSubmitMarker } from '@/crd/lib/dialogSubmitShortcut';
import { cn } from '@/crd/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/crd/primitives/avatar';
import { Button } from '@/crd/primitives/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/crd/primitives/dialog';
import { Input } from '@/crd/primitives/input';
import { initials } from './initials';
import { PresenceIndicator } from './PresenceIndicator';
import type { GroupMember, GroupNameIssue } from './types';

type GroupSettingsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The saved name, which the edited one is compared with for the discard guard. */
  displayName: string;
  /** The name as edited so far. */
  name: string;
  /** Absent for someone who may not rename the group: the name is then plain text, not a field. */
  onNameChange?: (name: string) => void;
  /** Why the edited name cannot be saved, as the consumer's rules decide; Save is disabled while it is set. */
  nameIssue?: GroupNameIssue;
  members: GroupMember[];
  /** Which of the members' profile links open in a new tab, as for links in messages; all of them by default. */
  newTabLinks?: NewTabLinks;
  /** Integration-supplied avatar display / uploader. */
  avatarSlot?: ReactNode;
  /** True when the avatar has an unsaved change (factored into the discard guard). */
  avatarDirty?: boolean;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  searchResults: ShareUser[];
  loadingSearch?: boolean;
  onAddMember?: (userId: string) => void;
  onRemoveMember?: (userId: string) => void;
  onLeaveGroup: () => void;
  onSave?: (displayName: string) => void;
  onDiscardUnavailableChanges?: () => void;
  saving?: boolean;
  updateError?: string | null;
};

/** Group settings: rename, change avatar (slot), add/remove members, leave. */
export function GroupSettingsDialog({
  open,
  onOpenChange,
  displayName,
  name,
  onNameChange,
  nameIssue,
  members,
  newTabLinks = 'all',
  avatarSlot,
  avatarDirty,
  searchQuery,
  onSearchChange,
  searchResults,
  loadingSearch,
  onAddMember,
  onRemoveMember,
  onLeaveGroup,
  onSave,
  onDiscardUnavailableChanges,
  saving,
  updateError,
}: GroupSettingsDialogProps) {
  const { t } = useTranslation(['crd-chat', 'crd-common']);
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);
  const [leaveOpen, setLeaveOpen] = useState(false);

  const isDirty = name.trim() !== displayName.trim() || Boolean(avatarDirty);

  const nameNoteId = useId();
  const nameError = nameIssue ? t('group.nameLengthError') : undefined;
  // An empty name is allowed: say what the group shows instead.
  const nameHint = onNameChange && !nameError && name.trim() === '' ? t('group.nameHint') : undefined;

  const { handleOpenChange, requestClose, guardElement } = useDialogCloseGuard({
    isDirty,
    onClose: () => onOpenChange(false),
    blockClose: saving,
  });

  const pendingRemoveMember = members.find(member => member.id === pendingRemoveId);

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          className="max-h-[85vh] overflow-y-auto"
          onOpenAutoFocus={event => {
            if (onNameChange) return;
            // Without the name field, the first control to take the focus would be "Leave group".
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t('group.settings')}</DialogTitle>
            <DialogDescription className="sr-only">{t('group.settings')}</DialogDescription>
          </DialogHeader>

          <div className="flex min-w-0 flex-col gap-4">
            {avatarSlot && <div className="flex items-center gap-3">{avatarSlot}</div>}

            {onNameChange ? (
              <div className="flex flex-col gap-1">
                <label htmlFor="crd-group-name" className="flex flex-col gap-1">
                  <span className="text-body-emphasis">{t('group.nameLabel')}</span>
                  <Input
                    id="crd-group-name"
                    value={name}
                    onChange={event => onNameChange(event.target.value)}
                    aria-invalid={Boolean(nameError) || undefined}
                    aria-describedby={nameError || nameHint ? nameNoteId : undefined}
                  />
                </label>
                {nameError ? (
                  <p id={nameNoteId} role="alert" className="text-caption text-destructive">
                    {nameError}
                  </p>
                ) : nameHint ? (
                  <p id={nameNoteId} className="text-caption text-muted-foreground">
                    {nameHint}
                  </p>
                ) : null}
              </div>
            ) : (
              name.trim() && (
                <div className="flex flex-col gap-1">
                  <span className="text-body-emphasis">{t('group.nameLabel')}</span>
                  <p className="text-subheader break-words">{name}</p>
                </div>
              )
            )}

            <div className="flex flex-col gap-2">
              <span className="text-body-emphasis">{t('group.members')}</span>
              {onAddMember && (
                <UserSelector
                  inlineResults={true}
                  selectedUsers={[]}
                  searchResults={searchResults}
                  searchQuery={searchQuery}
                  onSearchChange={onSearchChange}
                  onSelect={user => onAddMember(user.id)}
                  onRemove={() => {}}
                  loading={loadingSearch}
                  placeholder={t('group.addPlaceholder')}
                  searchAriaLabel={t('group.addPlaceholder')}
                  noResultsLabel={t('group.noResults')}
                  loadingLabel={t('list.loading')}
                />
              )}
              <ul className="flex flex-col gap-1">
                {members.map(member => (
                  <li key={member.id} className="flex items-center gap-3 rounded-md px-1 py-1.5">
                    <span className="relative flex shrink-0">
                      <Avatar className="size-8">
                        {member.avatarUrl && <AvatarImage src={member.avatarUrl} alt="" />}
                        <AvatarFallback className="text-caption">{initials(member.name)}</AvatarFallback>
                      </Avatar>
                      <PresenceIndicator presence={member.presence} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className={cn('text-body', member.profileUrl ? 'flex' : 'truncate')}>
                        {member.profileUrl ? (
                          // Truncates itself: a truncating parent would clip its focus ring.
                          <a
                            href={member.profileUrl}
                            {...(opensInNewTab(member.profileUrl, newTabLinks) && {
                              target: '_blank',
                              rel: 'noopener noreferrer',
                            })}
                            // Cmd/Ctrl+Enter on a link opens it in a new tab; it must not save the group.
                            data-dialog-submit-ignore=""
                            className="truncate rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {member.name}
                          </a>
                        ) : (
                          member.name
                        )}
                        {member.isCurrentUser && (
                          <span className="shrink-0 whitespace-pre text-muted-foreground"> ({t('group.you')})</span>
                        )}
                      </span>
                      {member.statusMessage && (
                        <span className="truncate text-caption text-muted-foreground" title={member.statusMessage}>
                          {member.statusMessage}
                        </span>
                      )}
                    </span>
                    {onRemoveMember && !member.isCurrentUser && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setPendingRemoveId(member.id)}
                        aria-label={t('group.removeMemberAria', { name: member.name })}
                      >
                        {t('group.removeMemberConfirm.confirm')}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {onDiscardUnavailableChanges && (
              <div>
                <p role="alert" className="text-caption text-destructive">
                  {t('group.unavailableChanges')}
                </p>
                <Button variant="ghost" onClick={onDiscardUnavailableChanges} disabled={saving}>
                  {t('crd-common:unsavedChanges.discard')}
                </Button>
              </div>
            )}
            {updateError !== undefined && (
              <p role="alert" className="text-caption text-destructive">
                {updateError || t('group.updateError')}
              </p>
            )}
            <div className="flex items-center justify-between border-t border-border pt-3">
              <Button variant="ghost" className="text-destructive" onClick={() => setLeaveOpen(true)}>
                {t('group.leave')}
              </Button>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={requestClose} disabled={saving}>
                  {t('actions.cancel')}
                </Button>
                {onSave && (
                  <Button
                    {...dialogSubmitMarker}
                    onClick={() => onSave(name)}
                    disabled={saving || Boolean(nameIssue || onDiscardUnavailableChanges)}
                    aria-busy={saving}
                  >
                    {t('group.save')}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      {guardElement}

      <ConfirmationDialog
        open={Boolean(onRemoveMember && pendingRemoveId)}
        onOpenChange={openState => !openState && setPendingRemoveId(null)}
        title={t('group.removeMemberConfirm.title')}
        description={t('group.removeMemberConfirm.description')}
        confirmLabel={t('group.removeMemberConfirm.confirm')}
        variant="destructive"
        onConfirm={() => {
          if (pendingRemoveMember) {
            onRemoveMember?.(pendingRemoveMember.id);
          }
          setPendingRemoveId(null);
        }}
      />
      <ConfirmationDialog
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        title={t('group.leaveConfirm.title')}
        description={t('group.leaveConfirm.description')}
        confirmLabel={t('group.leaveConfirm.confirm')}
        variant="destructive"
        onConfirm={() => {
          setLeaveOpen(false);
          onLeaveGroup();
        }}
      />
    </>
  );
}
