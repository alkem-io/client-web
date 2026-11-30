/**
 * The banner reads its copy from the `crd-language` bundle of the OFFERED language (FR-007), under offer.<lang>.*.
 * Upstream shipped the copy for Dutch only, so any other offer showed its bare code (the 'en' title of the user
 * report); every offerable language now has its copy, shown in that language whatever the page language.
 */
import { render, screen } from '@testing-library/react';
import { createInstance } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import languageBg from '@/crd/i18n/language/language.bg.json';
import languageDe from '@/crd/i18n/language/language.de.json';
import languageEn from '@/crd/i18n/language/language.en.json';
import languageEs from '@/crd/i18n/language/language.es.json';
import languageFr from '@/crd/i18n/language/language.fr.json';
import languageNl from '@/crd/i18n/language/language.nl.json';
import { LanguageOfferBannerConnector } from './LanguageOfferBannerConnector';

const bundles = { en: languageEn, nl: languageNl, es: languageEs, bg: languageBg, de: languageDe, fr: languageFr };
type Offerable = keyof typeof bundles;
// supportedLngs (core/i18n/config): every language the native configuration can list as eligible.
const OFFERABLE = Object.keys(bundles) as Offerable[];

const offer = vi.hoisted(() => ({ language: 'en' as string | null }));
vi.mock('./useCrdLanguage', () => ({
  useCrdLanguage: () => ({
    offeredLanguage: offer.language,
    onAcceptLanguageOffer: () => {},
    onDeclineLanguageOffer: () => {},
  }),
}));

const i18n = createInstance();

beforeAll(async () => {
  await i18n.init({
    // The page is in Dutch; the offer is in another language.
    lng: 'nl',
    fallbackLng: false,
    resources: Object.fromEntries(OFFERABLE.map(lng => [lng, { 'crd-language': bundles[lng] }])),
    interpolation: { escapeValue: false },
  });
});

beforeEach(() => {
  offer.language = 'en';
});

const renderBanner = () =>
  render(
    <I18nextProvider i18n={i18n}>
      <LanguageOfferBannerConnector />
    </I18nextProvider>
  );

describe('LanguageOfferBannerConnector copy', () => {
  it('an English offer reads as an English sentence, never the bare code', () => {
    renderBanner();

    expect(screen.getByText('Alkemio is also available in English.')).toBeInTheDocument();
    expect(screen.queryByText('en')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Yes, use English' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'No thanks, keep the current language' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dismiss language offer' })).toBeInTheDocument();
  });

  it.each(OFFERABLE)('the %s offer is shown in its own language from its own bundle', lng => {
    offer.language = lng;
    renderBanner();

    const copy = bundles[lng].offer[lng];
    expect(screen.getByText(copy.title)).toBeInTheDocument();
    expect(copy.title).not.toBe(lng);
    expect(screen.getByRole('button', { name: copy.accept })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: copy.decline })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: copy.dismiss })).toBeInTheDocument();
  });

  it('every bundle carries the copy for every offerable language, and the English source holds the shown text', () => {
    for (const lng of OFFERABLE) {
      expect(Object.keys(bundles[lng].offer).sort()).toEqual([...OFFERABLE].sort());
      for (const offered of OFFERABLE) {
        expect(Object.keys(bundles[lng].offer[offered]).sort()).toEqual(['accept', 'decline', 'dismiss', 'title']);
      }
      expect(languageEn.offer[lng]).toEqual(bundles[lng].offer[lng]);
    }
  });

  it('renders nothing while no offer is open', () => {
    offer.language = null;
    const { container } = renderBanner();

    expect(container).toBeEmptyDOMElement();
  });
});
