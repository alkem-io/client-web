import { Bell, Maximize2, Minimize2, Pencil, Settings } from 'lucide-react';
import { chatHeaderIconButtonClass, chatHeaderLargeIconClass } from '@/crd/components/chat/CallControls';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/crd/primitives/dropdown-menu';

/** The toggle the panel hands to a header menu when the header has no icon for it. */
export type ChatSettingsMenuToggles = {
  /** `label` names what choosing it does: expand, or collapse while `expanded`. */
  expand?: { label: string; expanded: boolean; onSelect: () => void };
};

export type ChatSettingsMenuItemsProps = ChatSettingsMenuToggles & {
  statusLabel: string;
  onEditStatus: () => void;
  notificationSettingsLabel: string;
  onOpenNotificationSettings: () => void;
};

/** The items about chat in general, whichever header menu lists them: the panel's expand toggle when given, your status and whether you show as online, and the notification settings. */
export function ChatSettingsMenuItems({
  expand,
  statusLabel,
  onEditStatus,
  notificationSettingsLabel,
  onOpenNotificationSettings,
}: ChatSettingsMenuItemsProps) {
  return (
    <>
      {expand && (
        <>
          <DropdownMenuItem onSelect={expand.onSelect}>
            {expand.expanded ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
            {expand.label}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
        </>
      )}
      <DropdownMenuItem onSelect={onEditStatus}>
        <Pencil aria-hidden="true" />
        {statusLabel}
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={onOpenNotificationSettings}>
        <Bell aria-hidden="true" />
        {notificationSettingsLabel}
      </DropdownMenuItem>
    </>
  );
}

type ChatSettingsMenuProps = ChatSettingsMenuItemsProps & {
  /** Accessible name of the gear. */
  label: string;
};

/** The gear in a chat header that has no conversation menu, e.g. the conversation list. */
export function ChatSettingsMenu({ label, ...items }: ChatSettingsMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild={true}>
        <button type="button" aria-label={label} className={chatHeaderIconButtonClass}>
          <Settings aria-hidden="true" className={chatHeaderLargeIconClass} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="z-[60] min-w-44">
        <ChatSettingsMenuItems {...items} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
