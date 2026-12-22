import { describe, expect, test } from 'vitest';
import { PLATFORM_LOGO_IDS, platformLogoSrc, toPlatformLogoId } from './platformLogo';

describe('platformLogo', () => {
  test('lists the eleven logos in order', () => {
    expect(PLATFORM_LOGO_IDS).toEqual([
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
    ]);
  });

  test('an unknown or absent logo is the standard logo', () => {
    expect(toPlatformLogoId('bogus')).toBe('standard');
    expect(toPlatformLogoId('')).toBe('standard');
    expect(toPlatformLogoId(undefined)).toBe('standard');
    expect(toPlatformLogoId(null)).toBe('standard');
    expect(toPlatformLogoId('halloween')).toBe('halloween');
  });

  test('only a seasonal logo has an image', () => {
    expect(platformLogoSrc('standard')).toBeUndefined();
    expect(platformLogoSrc('kings-day')).toBe('/logo-seasonal/kings-day.svg');
  });
});
