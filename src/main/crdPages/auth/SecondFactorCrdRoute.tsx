import type { SettingsFlow } from '@ory/kratos-client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTransactionScope } from '@/core/analytics/SentryTransactionScopeContext';
import { isAppMode } from '@/core/appMode/isAppMode';
import {
  AUTH_LOGOUT_PATH,
  PARAM_NAME_LOGOUT_SIGN_IN_AGAIN,
  PARAM_NAME_RETURN_URL,
} from '@/core/auth/authentication/constants/authentication.constants';
import useKratosFlow, { FlowTypeName } from '@/core/auth/authentication/hooks/useKratosFlow';
import usePasskeyScript from '@/core/auth/authentication/hooks/usePasskeyScript';
import { SECOND_FACTOR_PATH } from '@/core/auth/authentication/routeToSecondFactor';
import { usePageTitle } from '@/core/routing/usePageTitle';
import { useQueryParams } from '@/core/routing/useQueryParams';
import {
  SecondFactorRequiredCard,
  type SecondFactorRequiredState,
} from '@/crd/components/auth/SecondFactorRequiredCard';
import usePlatformOrigin from '@/domain/platform/routes/usePlatformOrigin';
import { AuthShellWrapper } from './AuthShellWrapper';
import { TwoStepVerification } from './TwoStepVerification';
import { adaptTwoStepVerification } from './twoStepVerificationModel';

/**
 * `/second-factor` — where a session refused by a second-factor rule is sent.
 * Built on the Kratos settings flow alone: the server answers this session's
 * GraphQL with the refusal, so the page issues none. The rule asks for a
 * sign-in with a second factor and two ways to pass the second step; how many
 * ways the person holds is read from the flow. Once they hold two, signing in
 * again (with the second factor) ends the refusal.
 */
export function SecondFactorCrdRoute() {
  useTransactionScope({ type: 'authentication' });
  const { t } = useTranslation('crd-auth');
  usePageTitle(t('secondFactorPage.title'));
  const platformOrigin = usePlatformOrigin();
  const returnUrl = useQueryParams().get(PARAM_NAME_RETURN_URL);
  const signInAgain = new URLSearchParams({ [PARAM_NAME_LOGOUT_SIGN_IN_AGAIN]: 'true' });
  const settingsReturn = new URL(SECOND_FACTOR_PATH, platformOrigin ?? window.location.origin);
  if (returnUrl) {
    signInAgain.set(PARAM_NAME_RETURN_URL, returnUrl);
    settingsReturn.searchParams.set(PARAM_NAME_RETURN_URL, returnUrl);
  }
  // Signing in again goes through the logout, which then lands on the sign-in: a sign-in on the live
  // identity-provider session would complete silently and never ask for the second step.
  const actions = {
    signInAgainHref: `${AUTH_LOGOUT_PATH}?${signInAgain}`,
    signOutHref: AUTH_LOGOUT_PATH,
  };

  // Enrolling in the app shell is not supported: the person is told to do it on the web first.
  if (isAppMode()) {
    return (
      <AuthShellWrapper>
        <SecondFactorRequiredCard state="app" {...actions} />
      </AuthShellWrapper>
    );
  }

  return <SecondFactorEnrolment returnTo={settingsReturn.href} actions={actions} />;
}

function SecondFactorEnrolment({
  returnTo,
  actions,
}: {
  returnTo: string;
  actions: { signInAgainHref: string; signOutHref: string };
}) {
  const params = useQueryParams();
  const flowId = params.get('flow') || undefined;
  // A wrong code or a password re-confirmation returns through Kratos's settings page, which hands
  // the browser back here with `?flow=` (see settingsFlowSecurityReturn).
  const { flow, loading, error } = useKratosFlow(FlowTypeName.Settings, flowId, {
    returnTo,
  });
  usePasskeyScript(flow?.ui?.nodes);
  // Enrolment answers in place (see TwoStepVerification): Kratos's latest answer, whatever its id, decides
  // whether the person has enrolled, until a newer flow is loaded.
  const [answered, setAnswered] = useState<{ to: SettingsFlow | undefined; flow: SettingsFlow }>();
  const current = answered && answered.to === flow ? answered.flow : flow;

  const model = current && !error ? adaptTwoStepVerification(current) : undefined;
  // A single way is not enough whatever this sign-in used: signing in again with it alone is refused too.
  const state: SecondFactorRequiredState = loading
    ? 'loading'
    : !model
      ? 'unavailable'
      : !model.enrolled
        ? 'enrol'
        : model.soleFactor
          ? 'secondWay'
          : 'enrolled';

  return (
    <AuthShellWrapper wide={state === 'enrol' || state === 'secondWay'}>
      <SecondFactorRequiredCard
        state={state}
        enrolment={
          current ? (
            <TwoStepVerification flow={current} onFlowChange={answer => setAnswered({ to: flow, flow: answer })} />
          ) : null
        }
        {...actions}
      />
    </AuthShellWrapper>
  );
}
