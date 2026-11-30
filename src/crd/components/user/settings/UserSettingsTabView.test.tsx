import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { UserSettingsTabView, type UserSettingsTabViewProps } from './UserSettingsTabView';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, ready: true }) }));

const props = (allowOtherUsersToSendMessages: boolean | undefined): UserSettingsTabViewProps => ({
  loading: false,
  allowOtherUsersToSendMessages,
  communicationSaving: false,
  onToggleAllowMessages: vi.fn(),
  currentLanguage: 'en',
  availableLanguages: [{ code: 'en', label: 'English' }],
  languageSaving: false,
  onLanguageChange: vi.fn(),
});

describe('UserSettingsTabView messages row', () => {
  it('shows the stored value as the switch', () => {
    render(<UserSettingsTabView {...props(false)} />);
    expect(screen.getByRole('switch', { name: 'user.settings.communication.allowMessagesLabel' })).toHaveAttribute(
      'aria-checked',
      'false'
    );
  });

  it('shows an unreadable value as unavailable, with no switch to invent one', () => {
    render(<UserSettingsTabView {...props(undefined)} />);
    expect(screen.queryByRole('switch', { name: 'user.settings.communication.allowMessagesLabel' })).toBeNull();
    expect(screen.getByText('tabs.unavailable')).toBeInTheDocument();
  });
});
