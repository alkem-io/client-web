import { Check, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AlkemioLogo } from '@/crd/components/common/AlkemioLogo';
import type { CrdFooterLinks, CrdLanguageOption } from '@/crd/layouts/types';
import { cn } from '@/crd/lib/utils';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/crd/primitives/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/crd/primitives/dropdown-menu';

type FooterProps = {
  links?: CrdFooterLinks;
  languages: CrdLanguageOption[];
  currentLanguage: string;
  onLanguageChange: (code: string) => void;
  onSupportClick?: () => void;
  /** Opens the Cookie settings sheet; the entry is left out when not given. */
  onCookieSettingsClick?: () => void;
  className?: string;
};

const linkClassName = 'hover:text-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring rounded-sm';

export function Footer({
  links,
  languages,
  currentLanguage,
  onLanguageChange,
  onSupportClick,
  onCookieSettingsClick,
  className,
}: FooterProps) {
  const { t } = useTranslation('crd-layout');

  const currentLabel = languages.find(l => currentLanguage.startsWith(l.code))?.label ?? 'English';

  return (
    <footer className={cn('py-8 px-4 sm:px-6 mt-auto border-t border-border bg-card', className)}>
      <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row items-center gap-4">
        {/* Copyright — prefixed with the Alkemio logo so the copyright reads as
            platform attribution, unambiguous even on branded space subdomains. */}
        <div className="md:flex-1 flex items-center gap-2 text-body text-muted-foreground">
          <AlkemioLogo className="w-5 h-5 shrink-0" />
          <span>{t('footer.copyright')}</span>
        </div>

        {/* Links */}
        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:gap-x-6 text-body text-muted-foreground"
        >
          {links?.terms && (
            <a href={links.terms} className={linkClassName}>
              {t('footer.terms')}
            </a>
          )}
          {links?.privacy && (
            <a href={links.privacy} className={linkClassName}>
              {t('footer.privacy')}
            </a>
          )}
          {links?.security && (
            <a href={links.security} className={linkClassName}>
              {t('footer.security')}
            </a>
          )}

          {onSupportClick ? (
            <button
              type="button"
              onClick={onSupportClick}
              className={cn(linkClassName, 'cursor-pointer bg-transparent border-none p-0 font-inherit text-body')}
            >
              {t('footer.support')}
            </button>
          ) : null}
          {links?.about && (
            <a href={links.about} className={linkClassName}>
              {t('footer.about')}
            </a>
          )}
          {links?.thirdPartyLicenses &&
            (links.thirdPartyLicensesInDialog ? (
              // the trigger and the dialog share one root, so closing returns focus to the button
              <Dialog>
                <DialogTrigger asChild={true}>
                  <button
                    type="button"
                    className={cn(
                      linkClassName,
                      'cursor-pointer bg-transparent border-none p-0 font-inherit text-body'
                    )}
                  >
                    {t('footer.thirdPartyLicenses')}
                  </button>
                </DialogTrigger>
                <DialogContent
                  className="flex h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl"
                  closeLabel={t('footer.close')}
                  aria-describedby={undefined}
                >
                  <DialogTitle className="border-b border-border px-6 py-4">
                    {t('footer.thirdPartyLicenses')}
                  </DialogTitle>
                  <iframe
                    src={links.thirdPartyLicenses}
                    title={t('footer.thirdPartyLicenses')}
                    className="w-full flex-1 border-0"
                  />
                </DialogContent>
              </Dialog>
            ) : (
              <a
                href={links.thirdPartyLicenses}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClassName}
                aria-label={`${t('footer.thirdPartyLicenses')} (${t('footer.opensInNewTab')})`}
              >
                {t('footer.thirdPartyLicenses')}
              </a>
            ))}
          {onCookieSettingsClick && (
            <button
              type="button"
              onClick={onCookieSettingsClick}
              className={cn(linkClassName, 'cursor-pointer bg-transparent border-none p-0 font-inherit text-body')}
            >
              {t('cookieConsent.settingsTitle')}
            </button>
          )}
        </nav>

        {/* Language selector */}
        <div className="md:flex-1 flex md:justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild={true}>
              <button
                type="button"
                className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-accent transition-colors text-body text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Globe aria-hidden="true" className="w-3.5 h-3.5" />
                <span>{currentLabel}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {languages.map(lang => (
                <DropdownMenuItem
                  key={lang.code}
                  onClick={() => onLanguageChange(lang.code)}
                  className={cn(
                    'flex items-center justify-between cursor-pointer',
                    currentLanguage.startsWith(lang.code) && 'bg-accent'
                  )}
                >
                  <span className="text-body">{lang.label}</span>
                  {currentLanguage.startsWith(lang.code) && (
                    <Check aria-hidden="true" className="w-4 h-4 shrink-0 text-primary" />
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </footer>
  );
}
