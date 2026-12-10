import { KRATOS_PUBLIC_PATH } from '@/core/auth/authentication/constants/authentication.constants';

/**
 * A link that starts a new Kratos browser flow which keeps the current flow's `return_to`.
 *
 * Inside a sign-in, the Kratos flow's `return_to` is the pending OIDC sign-in (the provider's
 * `login_challenge` continuation), and that continuation is what returns the person to where the
 * sign-in started, the native app included. A plain link to the sign-up or sign-in page starts a
 * flow without it, so switching between the two screens dropped the pending sign-in: an app sign-in
 * finished as a web sign-in in the sign-in sheet. Kratos itself checks `return_to` against its
 * allowed return URLs. Undefined when the current flow has no `return_to`.
 */
export function buildPendingSignInFlowHref(flowType: 'login' | 'registration', returnTo: string | undefined) {
  if (!returnTo) return undefined;
  return `${KRATOS_PUBLIC_PATH}/self-service/${flowType}/browser?return_to=${encodeURIComponent(returnTo)}`;
}
