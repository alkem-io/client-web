import { beforeEach, describe, expect, it, vi } from 'vitest';

const notify = vi.fn();

vi.mock('@/core/ui/notifications/useNotification', () => ({
  useNotification: () => notify,
}));

// The real English crd-common wording, so the assertions read what the user would see.
vi.mock('react-i18next', async () => {
  const { default: i18next } = await import('i18next');
  const { default: commonEn } = await import('@/crd/i18n/common/common.en.json');
  const instance = i18next.createInstance();
  await instance.init({
    lng: 'en',
    ns: ['crd-common'],
    defaultNS: 'crd-common',
    resources: { en: { 'crd-common': commonEn } },
    interpolation: { escapeValue: false },
  });
  return { useTranslation: () => ({ t: instance.t, i18n: instance }) };
});

import { ApolloError } from '@apollo/client';
import { useApolloErrorHandler, useServerErrorMessage } from './useApolloErrorHandler';

/** A requestUpload refusal as server-go presents it: VALIDATION with a machine message on the mutation's path. */
const uploadRefusal = (message: string) =>
  new ApolloError({ graphQLErrors: [{ message, path: ['requestUpload'], extensions: { code: 'VALIDATION' } }] });

const REFUSALS = [
  ['MIME_NOT_ALLOWED', "This file type isn't allowed here."],
  ['FILE_TOO_LARGE', 'The file is too large.'],
  ['QUOTA_EXCEEDED', 'There is not enough storage space left for this file.'],
] as const;

describe('an upload refused by the native server', () => {
  beforeEach(() => notify.mockReset());

  it.each(REFUSALS)('toasts %s once, as a sentence and not as its code', (code, wording) => {
    useApolloErrorHandler()(uploadRefusal(code));

    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith(wording, 'error', undefined);
  });

  it.each(REFUSALS)('answers %s with the same sentence to a caller that shows it itself', (code, wording) => {
    expect(useServerErrorMessage()(uploadRefusal(code), 'fallback')).toBe(wording);
  });

  it('still shows an ordinary VALIDATION field message verbatim, once', () => {
    const fieldMessage = 'blueprint.nodes/profile/tagline: at most 128 characters';
    useApolloErrorHandler()(
      new ApolloError({
        graphQLErrors: [{ message: fieldMessage, path: ['node'], extensions: { code: 'VALIDATION' } }],
      })
    );

    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith(fieldMessage, 'error', undefined);
  });
});
