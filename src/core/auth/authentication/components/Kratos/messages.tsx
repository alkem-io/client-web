import type { UiText } from '@ory/kratos-client/api';
import { has } from 'lodash-es';
import type { ReactNode } from 'react';
import { Trans, type TransProps, useTranslation } from 'react-i18next';
import type TranslationKey from '@/core/i18n/utils/TranslationKey';

/**
 * A message from Kratos is received in the form of an object with an id property. Kratos docs say:
 * This ID will not change and can be used to translate the message or use your own message content.
 * See https://www.ory.sh/docs/kratos/concepts/ui-user-interface
 */

/**
 * Kratos message id → Alkemio translation-key suffix (under `kratos.messages.*`).
 * Exported so the CRD auth integration layer can re-localise flow messages with
 * the same copy this MUI hook applies.
 */
export const kratosMessageTranslationKeys: Record<string, string> = {
  '1060001': 'successfully-recovered-password',
  '1060002': 'request-recover-password',
  '1060003': 'request-recover-password',
  '4070005': 'verification-flow-expired',
  '4060005': 'recovery-flow-expired',
  '1070009': 'verification-flow-continue',
  '4000007': 'login-flow-account-exists',
  '4000006': 'invalid-credentials',
  '4000002': 'claim-missing',
  '4000003': 'min-length',
  '1040009': 'pick-password',
  '1010016': 'oidc-account-linking-conflict',
  '4010011': 'account-disabled',
  '1050001': 'settings-changes-saved',
  '1010003': 'confirm-it-is-you',
};

export const useKratosT = () => {
  const { i18n } = useTranslation();

  const kratosT = (kratosMessage: UiText): ReactNode | string => {
    if (has(kratosMessageTranslationKeys, kratosMessage.id)) {
      const label = kratosMessageTranslationKeys[kratosMessage.id];
      const replacement = kratosMessage.context as Record<string, string | number>;

      // It's hard to convince t() that the constructed label is a valid translation key
      return (
        <Trans
          i18nKey={`kratos.messages.${label}` as unknown as TransProps<TranslationKey>['i18nKey']}
          components={{ strong: <strong />, li: <li />, br: <br /> }}
          values={replacement}
        />
      );
    }
    return kratosMessage.text;
  };

  return {
    t: kratosT,
    i18n,
  };
};
