import type { ReactNode } from 'react';

export type CrdAuthenticationState = boolean | 'loading' | 'unavailable';

export type CrdUserInfo = {
  name: string;
  avatarUrl?: string;
  initials: string;
  /** Strongest held platform role — always `roles[0]`. */
  role?: string;
  /** Every held platform role label, most-privileged first. */
  roles?: string[];
};

export type CrdNavigationHrefs = {
  home: string;
  spaces: string;
  messages?: string;
  notifications?: string;
  profile?: string;
  account?: string;
  admin: string;
  login: string;
};

export type CrdFooterLinks = {
  terms?: string;
  privacy?: string;
  security?: string;
  about?: string;
  /** The third-party licence notices page; opens in a new tab. */
  thirdPartyLicenses?: string;
  /** Show that page in a dialog instead: for the store app and the installed PWA, which have no tabs and no back control. */
  thirdPartyLicensesInDialog?: boolean;
};

export type CrdLanguageOption = {
  code: string;
  label: string;
};

export type CrdAppearance = 'light' | 'dark' | 'system';

export type CrdPlatformNavigationItem = {
  icon: ReactNode;
  label: string;
  href: string;
};

export type CrdNotificationItemData = {
  id: string;
  /**
   * Pre-rendered ReactNode. The consumer is responsible for rendering `<Trans>`
   * (for translation strings with HTML tags like `<b>`, `<br />`, `<i>`) or any
   * other rich content. Never a raw template string that would display escaped.
   */
  title: ReactNode;
  /** Pre-rendered ReactNode — see `title`. Omitted when the description key resolves to empty. */
  description?: ReactNode;
  /**
   * Pre-rendered ReactNode of the user-generated comment/message, typically
   * rendered via `InlineMarkdown` so markdown/HTML is rendered (not displayed
   * as escaped text).
   */
  comment?: ReactNode;
  avatarUrl?: string;
  avatarFallback: string;
  timestamp: string;
  isUnread: boolean;
  href?: string;
  typeBadgeIcon?: ReactNode;
};

export type CrdNotificationFilter = {
  key: string;
  label: string;
  hasUnread?: boolean;
};
