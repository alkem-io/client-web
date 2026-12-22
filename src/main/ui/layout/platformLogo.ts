/** The top-bar logos a settings administrator can choose. The server stores any short string; this is the only list. */
export const PLATFORM_LOGO_IDS = [
  'standard',
  'lunar-new-year',
  'valentine',
  'easter',
  'kings-day',
  'pride',
  'halloween',
  'sinterklaas',
  'christmas',
  'new-year-fireworks',
  'winter',
] as const;

export type PlatformLogoId = (typeof PLATFORM_LOGO_IDS)[number];

/** Absent, empty or unknown values are the standard logo. */
export const toPlatformLogoId = (value?: string | null): PlatformLogoId =>
  PLATFORM_LOGO_IDS.find(id => id === value) ?? 'standard';

/** The seasonal artwork under `public/logo-seasonal/`; the standard logo has none. */
export const platformLogoSrc = (id: PlatformLogoId): string | undefined =>
  id === 'standard' ? undefined : `/logo-seasonal/${id}.svg`;
