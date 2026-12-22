import { Bell, BellOff, EllipsisVertical, LogOut, Pin, PinOff, Settings2 } from 'lucide-react';
import { chatHeaderIconButtonClass, chatHeaderLargeIconClass } from '@/crd/components/chat/CallControls';
import { ChatSettingsMenuItems, type ChatSettingsMenuItemsProps } from '@/crd/components/chat/ChatSettingsMenu';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/crd/primitives/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/crd/primitives/tooltip';

type ChatOptionsMenuProps = ChatSettingsMenuItemsProps & {
  /** Tooltip and accessible name of the trigger. */
  label: string;
  pinned: boolean;
  /** "Pin" or "Unpin", matching `pinned`. */
  pinLabel: string;
  onTogglePin: () => void;
  muted: boolean;
  mutePending?: boolean;
  /** "Mute" or "Unmute", matching `muted`. */
  muteLabel: string;
  onToggleMute: () => void;
  /** Group chats only: the group's settings and leave are omitted when not given. */
  settingsLabel?: string;
  onOpenSettings?: () => void;
  leaveLabel?: string;
  /** Called when "leave" is chosen; the consumer confirms before leaving. */
  onLeave?: () => void;
};

/**
 * The "more" menu in a conversation's header, and its only menu: the chat's own
 * options (pin, mute and, for a group, settings and leave) and the items about
 * chat in general, so none of them needs another header icon.
 */
export function ChatOptionsMenu({
  label,
  pinned,
  pinLabel,
  onTogglePin,
  muted,
  mutePending,
  muteLabel,
  onToggleMute,
  settingsLabel,
  onOpenSettings,
  leaveLabel,
  onLeave,
  ...chatSettings
}: ChatOptionsMenuProps) {
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild={true}>
          <DropdownMenuTrigger asChild={true}>
            <button type="button" aria-label={label} className={chatHeaderIconButtonClass}>
              <EllipsisVertical aria-hidden="true" className={chatHeaderLargeIconClass} />
            </button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="z-[60] min-w-44">
        <DropdownMenuItem onSelect={onTogglePin}>
          {pinned ? <PinOff aria-hidden="true" /> : <Pin aria-hidden="true" />}
          {pinLabel}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={mutePending} onSelect={onToggleMute}>
          {muted ? <Bell aria-hidden="true" /> : <BellOff aria-hidden="true" />}
          {muteLabel}
        </DropdownMenuItem>
        {onOpenSettings && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onOpenSettings}>
              <Settings2 aria-hidden="true" />
              {settingsLabel}
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <ChatSettingsMenuItems {...chatSettings} />
        {onLeave && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onLeave}>
              <LogOut aria-hidden="true" />
              {leaveLabel}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
