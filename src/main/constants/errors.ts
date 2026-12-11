// since all the errors are in this enum and not all of them are graphql related
// this enum will grow with time
// Keep in sync with the backend file server/src/common/enums/alkemio.error.status.ts
export enum AlkemioGraphqlErrorCode {
  ENTITY_NOT_FOUND = 'ENTITY_NOT_FOUND',
  FORBIDDEN = 'FORBIDDEN',
  FORBIDDEN_POLICY = 'FORBIDDEN_POLICY',
  UNSPECIFIED = 'UNSPECIFIED',
  URL_RESOLVER_ERROR = 'URL_RESOLVER_ERROR',
  // 062 — organization associates
  ROLESET_APPLICATIONS_NOT_ACCEPTED = 'ROLESET_APPLICATIONS_NOT_ACCEPTED',
  ROLESET_JOIN_NOT_ELIGIBLE = 'ROLESET_JOIN_NOT_ELIGIBLE',
  ROLESET_ALREADY_MEMBER = 'ROLESET_ALREADY_MEMBER',
  ROLESET_POLICY_ROLE_LIMITS_VIOLATED = 'ROLESET_POLICY_ROLE_LIMITS_VIOLATED',
  // Resending the same platform invitation email again inside its cool-down window.
  ROLESET_INVITATION_RESEND_THROTTLED = 'ROLESET_INVITATION_RESEND_THROTTLED',
  // The same cool-down refusal as sent by the native server.
  INVITATION_RESEND_TOO_SOON = 'INVITATION_RESEND_TOO_SOON',
  // A Platform Support user acting on their own account on an organization's Community tab.
  PLATFORM_SUPPORT_SELF_TARGET = 'PLATFORM_SUPPORT_SELF_TARGET',
  // The recipient has turned direct messaging off.
  MESSAGING_NOT_ENABLED = 'MESSAGING_NOT_ENABLED',
  // The sender has used up their hourly message allowance.
  MESSAGE_SEND_LIMIT_REACHED = 'MESSAGE_SEND_LIMIT_REACHED',
  // A rule requires a second factor this session did not use; the client routes to /second-factor.
  SECOND_FACTOR_REQUIRED = 'SECOND_FACTOR_REQUIRED',
}
