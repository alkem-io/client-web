import type { SettingsFlow } from '@ory/kratos-client';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { downloadTextFile } from '@/core/utils/downloadTextFile';
import { TwoStepVerificationSection } from '@/crd/components/user/settings/TwoStepVerificationSection';
import { invokePasskeyTrigger, translatePasskeyError } from './passkeyTrigger';
import { postKratosForm } from './postKratosForm';
import { submitKratosSettings } from './submitKratosSettings';
import { adaptTwoStepVerification, type TwoStepVerificationModel } from './twoStepVerificationModel';
import { useKratosMessageCopy } from './useKratosMessageCopy';

const RECOVERY_CODES_FILENAME = 'alkemio-recovery-codes.txt';

type TwoStepVerificationProps = {
  flow: SettingsFlow;
  /** A rule requires a second factor of this person (removing the last one warns). */
  requirementCovered?: boolean;
  /** This sign-in counted a single way to pass the second step where a rule asks for two. */
  secondWayNeeded?: boolean;
  /** Kratos answered a submission with this flow, which the section now shows. */
  onFlowChange?: (flow: SettingsFlow) => void;
};

/**
 * The two-step verification section wired to a Kratos settings flow. Every
 * action is submitted to the flow as JSON and the section shows the flow Kratos
 * answers with, outcome messages included, without reloading the page; when
 * Kratos sends the browser elsewhere first (re-confirming an old session), the
 * browser goes. An answer that is neither falls back to a native POST, which
 * lets Kratos render the outcome itself. A security key is registered through
 * Ory's script, which submits its own form.
 */
export const TwoStepVerification = ({
  flow,
  requirementCovered,
  secondWayNeeded,
  onFlowChange,
}: TwoStepVerificationProps) => {
  const { t } = useTranslation();
  const { t: tSettings } = useTranslation('crd-contributorSettings');
  const translateKratosMessages = useKratosMessageCopy();
  const [securityKeyError, setSecurityKeyError] = useState<string>();
  // Kratos's latest answer wins until the page hands in another flow. The answer may carry a new id:
  // a submission to a flow Kratos has already completed is answered on a fresh one.
  const [answered, setAnswered] = useState<{ to: SettingsFlow; flow: SettingsFlow }>();
  const current = answered?.to === flow ? answered.flow : flow;
  const model = adaptTwoStepVerification(current);
  // Only the latest submission's answer is shown: an older one arriving late is dropped.
  const latest = useRef(0);
  const post = (
    fields: Record<string, string>,
    // Submitted next, on the flow Kratos answers with, instead of showing that answer.
    next?: (answered: TwoStepVerificationModel) => Record<string, string>,
    action = model.action
  ) => {
    const submission = ++latest.current;
    return submitKratosSettings(action, fields).then(
      outcome => {
        if (submission !== latest.current) return;
        if (outcome.kind === 'redirect') {
          window.location.assign(outcome.to);
          return;
        }
        if (next) {
          const answered = adaptTwoStepVerification(outcome.flow);
          post(next(answered), undefined, answered.action);
          return;
        }
        setAnswered({ to: flow, flow: outcome.flow });
        onFlowChange?.(outcome.flow);
      },
      () => {
        if (submission === latest.current) postKratosForm(action, fields);
      }
    );
  };
  // Recovery codes never remain as the only second step. They go first, so an interruption leaves the factor alone.
  const removeFactor = (removal: (on: TwoStepVerificationModel) => Record<string, string>) =>
    model.lastRealFactor ? post(model.fields.removeRecoveryCodes(), removal) : post(removal(model));

  // Kratos's only refusal of a key's name is a missing one; its own text names the form field.
  const registration = model.securityKeys?.registration;
  const securityKeys =
    registration?.nameError && model.securityKeys
      ? {
          ...model.securityKeys,
          registration: { ...registration, nameError: tSettings('user.security.twoStep.securityKeys.nameRequired') },
        }
      : model.securityKeys;

  // The sign-in's count stays as it was until the person signs in again, so a way added since is read from the flow.
  // The first factor was confirmed here when the flow handed in held none and Kratos's answer holds one. A page
  // that hands each answer back in as the flow (the secure-your-account page) speaks for itself instead.
  const holdsTwoWays = model.enrolled && !model.soleFactor;
  const firstFactorConfirmed = model.soleFactor && !adaptTwoStepVerification(flow).enrolled;
  const secondWayNotice = secondWayNeeded
    ? holdsTwoWays
      ? 'added'
      : 'needed'
    : firstFactorConfirmed
      ? 'suggested'
      : undefined;

  const flowMessages = translateKratosMessages(model.messages).map(({ type, text }) => ({ type, text }));
  const messages = securityKeyError
    ? [...flowMessages, { type: 'error' as const, text: securityKeyError }]
    : flowMessages;

  return (
    <TwoStepVerificationSection
      authenticator={model.authenticator}
      recoveryCodes={model.recoveryCodes}
      securityKeys={securityKeys}
      messages={messages}
      warnOnLastFactor={Boolean(requirementCovered) && (model.soleFactor || model.lastRealFactor)}
      removesRecoveryCodesWithFactor={model.lastRealFactor}
      secondWayNotice={secondWayNotice}
      onConfirmAuthenticator={code => post(model.fields.confirmAuthenticator(code))}
      onRemoveAuthenticator={() => removeFactor(on => on.fields.removeAuthenticator())}
      onGenerateRecoveryCodes={() => post(model.fields.generateRecoveryCodes())}
      onConfirmRecoveryCodes={() => post(model.fields.confirmRecoveryCodes())}
      onCopyRecoveryCodes={navigator.clipboard ? codes => navigator.clipboard.writeText(codes.join('\n')) : undefined}
      onDownloadRecoveryCodes={codes => {
        downloadTextFile(`${codes.join('\n')}\n`, RECOVERY_CODES_FILENAME);
        // A downloaded file is a saved copy: the codes count from here (operator ruling, spec FR-016).
        post(model.fields.confirmRecoveryCodes());
      }}
      onRemoveRecoveryCodes={() => post(model.fields.removeRecoveryCodes())}
      onRemoveSecurityKey={id => removeFactor(on => on.fields.removeSecurityKey(id))}
      onAddSecurityKey={value => {
        setSecurityKeyError(undefined);
        invokePasskeyTrigger('oryWebAuthnRegistration', value).catch(error =>
          setSecurityKeyError(translatePasskeyError(t, error))
        );
      }}
    />
  );
};
