import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { Footer } from './Footer';

// Stub i18n so `t(key)` returns the key, letting us assert against the stable
// `footer.*` keys instead of the resolved copy.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const baseProps = {
  languages: [
    { code: 'en', label: 'English' },
    { code: 'nl', label: 'Nederlands' },
  ],
  currentLanguage: 'en',
  onLanguageChange: vi.fn(),
  links: {
    terms: '/terms',
    privacy: '/privacy',
    security: '/security',
    about: '/about',
    thirdPartyLicenses: '/third-party-licenses.html',
  },
};

describe('Footer (#10057 — platform attribution logo)', () => {
  test('renders the Alkemio logo immediately before the copyright line', () => {
    render(<Footer {...baseProps} />);

    const copyright = screen.getByText('footer.copyright');
    // The logo and the copyright text share the same flex container.
    const copyrightGroup = copyright.parentElement as HTMLElement;
    const logo = within(copyrightGroup).getByRole('img', { name: 'Alkemio' });

    // The logo precedes the copyright text in DOM order (GitHub-style prefix),
    // so it reads as platform attribution.
    expect(logo.compareDocumentPosition(copyright) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('the copyright logo is exposed to assistive technology (not aria-hidden)', () => {
    render(<Footer {...baseProps} />);

    const copyright = screen.getByText('footer.copyright');
    const copyrightGroup = copyright.parentElement as HTMLElement;
    const logo = within(copyrightGroup).getByRole('img', { name: 'Alkemio' });

    // The logo announces "Alkemio" right before the copyright — it must NOT be
    // hidden from screen readers, otherwise the attribution goal is lost.
    expect(logo.closest('[aria-hidden="true"]')).toBeNull();
  });

  test('the footer keeps the square logo', () => {
    const { container } = render(<Footer {...baseProps} />);
    const paths = container.querySelectorAll('[data-name="alkemio-logo"] svg path');
    expect(paths).toHaveLength(4);
    expect(paths[0]).toHaveAttribute('fill', '#09BCD4');
  });

  test('does not regress existing footer links', () => {
    render(<Footer {...baseProps} />);

    expect(screen.getByRole('link', { name: 'footer.terms' })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: 'footer.privacy' })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: 'footer.security' })).toHaveAttribute('href', '/security');
    expect(screen.getByRole('link', { name: 'footer.about' })).toHaveAttribute('href', '/about');
  });

  test('opens the static third-party licence notices page in a new tab', () => {
    render(<Footer {...baseProps} />);

    const link = screen.getByRole('link', { name: 'footer.thirdPartyLicenses (footer.opensInNewTab)' });
    expect(link).toHaveAttribute('href', '/third-party-licenses.html');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  test('shows the notices page in a dialog where there are no tabs (store app, installed PWA)', async () => {
    render(<Footer {...baseProps} links={{ ...baseProps.links, thirdPartyLicensesInDialog: true }} />);

    expect(screen.queryByRole('link', { name: /footer.thirdPartyLicenses/ })).toBeNull();
    const trigger = screen.getByRole('button', { name: 'footer.thirdPartyLicenses' });
    await userEvent.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'footer.thirdPartyLicenses' });
    expect(within(dialog).getByTitle('footer.thirdPartyLicenses')).toHaveAttribute('src', '/third-party-licenses.html');

    await userEvent.click(within(dialog).getByRole('button', { name: 'footer.close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(trigger).toHaveFocus();
  });

  test('places the Cookie settings entry after About and before the language picker, and opens the settings', async () => {
    const onCookieSettingsClick = vi.fn();
    render(<Footer {...baseProps} onCookieSettingsClick={onCookieSettingsClick} />);

    const about = screen.getByRole('link', { name: 'footer.about' });
    const cookieSettings = screen.getByRole('button', { name: 'cookieConsent.settingsTitle' });
    const languagePicker = screen.getByRole('button', { name: 'English' });
    expect(about.compareDocumentPosition(cookieSettings) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(cookieSettings.compareDocumentPosition(languagePicker) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await userEvent.click(cookieSettings);
    expect(onCookieSettingsClick).toHaveBeenCalledTimes(1);
  });
});
