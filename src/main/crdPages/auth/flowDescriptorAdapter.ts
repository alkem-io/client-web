import type {
  LoginFlow,
  RecoveryFlow,
  RegistrationFlow,
  SettingsFlow,
  UiNode,
  UiNodeImageAttributes,
  UiNodeInputAttributes,
  UiNodeTextAttributes,
  UiText,
  VerificationFlow,
} from '@ory/kratos-client';
import {
  KRATOS_REMOVED_FIELDS_DEFAULT,
  KRATOS_REQUIRED_FIELDS,
  KRATOS_VERIFICATION_CONTINUE_LINK_ID,
} from '@/core/auth/authentication/components/Kratos/constants';
import {
  getPasskeyTriggerType,
  isAnchorNode,
  isHiddenInput,
  isImageNode,
  isInputNode,
  isPasskeyAutocompleteInit,
  isPasskeyTrigger,
  isScriptNode,
  isSubmitButton,
  isTextNode,
} from '@/core/auth/authentication/components/Kratos/helpers';
import { kratosMessageTranslationKeys } from '@/core/auth/authentication/components/Kratos/messages';
import { socialProviderCustomizations } from '@/core/auth/authentication/socialProviderCustomizations';
import {
  emptySecondFactorGroup,
  type KratosCheckboxNode,
  type KratosFlowDescriptor,
  type KratosFlowType,
  type KratosImageNode,
  type KratosMessage,
  type KratosMessageType,
  type KratosOidcButtonNode,
  type KratosPasskeyButtonNode,
  type KratosPasskeyTrigger,
  type KratosSubmitButtonNode,
  type KratosTextInputNode,
  type KratosTextNode,
} from '@/crd/components/auth/flowDescriptor';

const ACCEPT_TERMS_FIELD = 'traits.accepted_terms';

type AnyKratosFlow = LoginFlow | RegistrationFlow | RecoveryFlow | VerificationFlow | SettingsFlow;
type InputNode = UiNode & { attributes: UiNodeInputAttributes };

const REMOVED_FIELD_NAMES = new Set(
  KRATOS_REMOVED_FIELDS_DEFAULT.map(field => (field as { name?: string }).name).filter(
    (name): name is string => typeof name === 'string'
  )
);

// Kratos settings flow exposes the full profile method (email + name + accept-terms
// + a "profile" submit button) alongside the password method. We use settings only
// to complete password recovery, so the profile inputs and submit are stripped —
// the user is just here to set a new password. Mirrors the MUI `SettingsPage`
// `REMOVED_FIELDS` list.
const SETTINGS_REMOVED_INPUT_NAMES = new Set([
  'traits.email',
  'traits.name.first',
  'traits.name.last',
  'traits.accepted_terms',
]);

function toMessage(text: UiText): KratosMessage {
  return {
    id: text.id,
    type: (text.type as KratosMessageType) ?? 'info',
    text: text.text,
    context: text.context as Record<string, unknown> | undefined,
  };
}

function toInputType(type: string | undefined): KratosTextInputNode['type'] {
  switch (type) {
    case 'email':
      return 'email';
    case 'password':
      return 'password';
    case 'tel':
      return 'tel';
    default:
      return 'text';
  }
}

function resolveAutocomplete(attrs: UiNodeInputAttributes, flowType: KratosFlowType): string | undefined {
  if (attrs.type === 'email' || attrs.name === 'identifier') {
    return 'username';
  }
  if (attrs.type === 'password') {
    return flowType === 'registration' || flowType === 'settings' ? 'new-password' : 'current-password';
  }
  return attrs.autocomplete;
}

function toTextInputNode(node: InputNode, flowType: KratosFlowType): KratosTextInputNode {
  const attrs = node.attributes;
  return {
    name: attrs.name,
    type: toInputType(attrs.type),
    label: node.meta.label?.text ?? '',
    required: Boolean(attrs.required) || KRATOS_REQUIRED_FIELDS.includes(attrs.name),
    disabled: Boolean(attrs.disabled),
    value: attrs.value == null ? '' : String(attrs.value),
    messages: (node.messages ?? []).map(toMessage),
    autocomplete: resolveAutocomplete(attrs, flowType),
  };
}

function toSubmitNode(node: InputNode): KratosSubmitButtonNode {
  const attrs = node.attributes;
  return {
    name: attrs.name,
    value: attrs.value == null ? '' : String(attrs.value),
    label: node.meta.label?.text ?? '',
    disabled: Boolean(attrs.disabled),
    labelContext: node.meta.label?.context as Record<string, unknown> | undefined,
  };
}

function toOidcNode(node: InputNode): KratosOidcButtonNode {
  const attrs = node.attributes;
  const value = attrs.value == null ? '' : String(attrs.value);
  return {
    name: attrs.name,
    value,
    label: node.meta.label?.text ?? value,
    disabled: Boolean(attrs.disabled),
    customisation: socialProviderCustomizations[value],
  };
}

function toPasskeyNode(node: InputNode, trigger: KratosPasskeyTrigger): KratosPasskeyButtonNode {
  const attrs = node.attributes;
  return {
    name: attrs.name,
    value: attrs.value == null ? '' : String(attrs.value),
    label: node.meta.label?.text ?? '',
    disabled: Boolean(attrs.disabled),
    trigger,
  };
}

export const SECOND_FACTOR_GROUPS = {
  totp: 'totp',
  lookup_secret: 'lookupSecret',
  webauthn: 'webauthn',
} as const;

function toTextNode(node: UiNode & { attributes: UiNodeTextAttributes }): KratosTextNode {
  return {
    id: node.attributes.id,
    text: node.attributes.text.text,
    context: node.attributes.text.context as Record<string, unknown> | undefined,
  };
}

function toImageNode(node: UiNode & { attributes: UiNodeImageAttributes }): KratosImageNode {
  return {
    src: node.attributes.src,
    alt: node.meta.label?.text ?? '',
    width: node.attributes.width,
    height: node.attributes.height,
  };
}

/**
 * Converts a Kratos flow into a plain `KratosFlowDescriptor` the CRD layer can
 * render. Buckets every `flow.ui.nodes` entry by its semantic group, mirroring
 * the MUI `KratosUI` grouping. The `@ory/kratos-client` dependency stops here.
 */
type FlowDescriptorOptions = {
  /**
   * Settings flow only. When `true`, the passkey / WebAuthn registration nodes
   * are kept (so the User Security tab's Passkeys card can render its register
   * button); they remain stripped by default, since the recovery-completion
   * settings flow renders only the new-password fields.
   */
  keepPasskeys?: boolean;
  /**
   * Settings flow only. When `true`, the password method's input + submit are
   * stripped — used by the User Security tab's Passkeys card, which shares the
   * same flow as the (separate) password card and must not re-render the
   * password fields. Defaults to keeping them (recovery-completion).
   */
  dropPasswordMethod?: boolean;
  /**
   * Settings flow only. When `true`, flow-level `ui.messages` are dropped —
   * used by cards that share one settings flow with other cards, where a
   * flow-level message belongs to whichever method (`flow.active`) produced it
   * and must render only in that method's card. Defaults to keeping them
   * (recovery-completion renders the flow alone).
   */
  dropFlowMessages?: boolean;
  /**
   * Settings flow only. When `true`, the second-factor methods (`totp`,
   * `lookup_secret`, `webauthn`) are kept; they are stripped by default for the
   * same reason the passkey nodes are.
   */
  keepSecondFactor?: boolean;
};

export function flowDescriptorAdapter(
  flow: AnyKratosFlow,
  flowType: KratosFlowType,
  options: FlowDescriptorOptions = {}
): KratosFlowDescriptor {
  const groups: KratosFlowDescriptor['groups'] = {
    hidden: [],
    default: [],
    password: [],
    rest: [],
    submit: [],
    oidc: [],
    passkey: [],
    totp: emptySecondFactorGroup(),
    lookupSecret: emptySecondFactorGroup(),
    webauthn: emptySecondFactorGroup(),
    anchors: [],
  };

  let acceptTerms: KratosCheckboxNode | undefined;

  for (const node of flow.ui.nodes) {
    if (isScriptNode(node)) {
      continue;
    }
    if (isInputNode(node) && REMOVED_FIELD_NAMES.has(node.attributes.name)) {
      continue;
    }
    if (flowType === 'settings') {
      // The CRD settings flow is only ever reached to finish a password
      // recovery (via the email link). Kratos also exposes social-account
      // *linking* (oidc) and passkey/WebAuthn registration here — out of
      // context for a recovery-completion page, and the link buttons
      // (name="link", not "provider") trip CrdKratosFlow's validation gate.
      // Strip them so only the new-password fields remain.
      if (node.group === 'oidc') {
        continue;
      }
      if (!options.keepPasskeys && node.group === 'passkey') {
        continue;
      }
      if (!options.keepSecondFactor && node.group in SECOND_FACTOR_GROUPS) {
        continue;
      }
      // Drop the profile method's inputs and its dedicated submit button —
      // settings flow is only used to finish password recovery here.
      if (isInputNode(node)) {
        if (SETTINGS_REMOVED_INPUT_NAMES.has(node.attributes.name)) {
          continue;
        }
        if (isSubmitButton(node) && node.attributes.value === 'profile') {
          continue;
        }
        // Passkeys card: drop the password input and its `method=password`
        // submit so the shared settings flow renders only the passkey method.
        if (options.dropPasswordMethod) {
          if (node.attributes.name === 'password' || node.attributes.name === 'password_identifier') {
            continue;
          }
          if (isSubmitButton(node) && node.attributes.value === 'password') {
            continue;
          }
        }
      }
    }
    if (isPasskeyAutocompleteInit(node)) {
      continue;
    }
    // The accept-terms checkbox is rendered separately (above the form fields),
    // not as a regular input — extract it out of the node groups.
    if (isInputNode(node) && node.attributes.name === ACCEPT_TERMS_FIELD) {
      const attrs = node.attributes;
      acceptTerms = {
        name: attrs.name,
        value: 'true',
        required: Boolean(attrs.required) || KRATOS_REQUIRED_FIELDS.includes(attrs.name),
        disabled: Boolean(attrs.disabled),
        checked: attrs.value === true || attrs.value === 'true',
        messages: (node.messages ?? []).map(toMessage),
      };
      continue;
    }
    if (isHiddenInput(node)) {
      groups.hidden.push({
        name: node.attributes.name,
        value: node.attributes.value == null ? '' : String(node.attributes.value),
      });
      continue;
    }
    // Anchor nodes — e.g. the post-verification "Continue" link. For the
    // verification continue anchor (Kratos label id 1070009) we rewrite the
    // href to the flow's own action URL so the "Continue" button always lands
    // on the right destination, matching the MUI `VerificationPage` rewrite.
    if (isAnchorNode(node)) {
      const isVerificationContinue =
        flowType === 'verification' && node.meta.label?.id === KRATOS_VERIFICATION_CONTINUE_LINK_ID;
      groups.anchors.push({
        href: isVerificationContinue ? (flow.ui.action ?? node.attributes.href) : node.attributes.href,
        label: node.meta.label?.text ?? node.attributes.title?.text ?? '',
      });
      continue;
    }

    switch (node.group) {
      case 'oidc':
        if (isSubmitButton(node)) {
          groups.oidc.push(toOidcNode(node));
        } else if (isInputNode(node)) {
          groups.rest.push(toTextInputNode(node, flowType));
        }
        break;
      case 'passkey': {
        if (flowType === 'settings' && isSubmitButton(node) && node.attributes.name === 'passkey_remove') {
          groups.submit.push(toSubmitNode(node));
          break;
        }
        const trigger = isPasskeyTrigger(node)
          ? (getPasskeyTriggerType(node) as KratosPasskeyTrigger | undefined)
          : undefined;
        if (trigger && isInputNode(node)) {
          groups.passkey.push(toPasskeyNode(node, trigger));
        }
        break;
      }
      case 'totp':
      case 'lookup_secret':
      case 'webauthn': {
        const target = groups[SECOND_FACTOR_GROUPS[node.group]];
        if (isTextNode(node)) {
          target.texts.push(toTextNode(node));
        } else if (isImageNode(node)) {
          target.images.push(toImageNode(node));
        } else if (isInputNode(node) && isPasskeyTrigger(node)) {
          target.triggers.push(toPasskeyNode(node, getPasskeyTriggerType(node) as KratosPasskeyTrigger));
        } else if (isSubmitButton(node)) {
          target.submits.push(toSubmitNode(node));
        } else if (isInputNode(node)) {
          target.inputs.push(toTextInputNode(node, flowType));
        }
        break;
      }
      case 'code':
      case 'password':
      case 'profile':
        if (isSubmitButton(node)) {
          groups.submit.push(toSubmitNode(node));
        } else if (isInputNode(node)) {
          groups.password.push(toTextInputNode(node, flowType));
        }
        break;
      case 'default':
        if (isSubmitButton(node)) {
          groups.submit.push(toSubmitNode(node));
        } else if (isInputNode(node)) {
          groups.default.push(toTextInputNode(node, flowType));
        }
        break;
      default:
        if (isSubmitButton(node)) {
          groups.submit.push(toSubmitNode(node));
        } else if (isInputNode(node)) {
          groups.rest.push(toTextInputNode(node, flowType));
        }
        break;
    }
  }

  groups.oidc.sort(
    (a, b) =>
      (a.customisation?.sortOrder ?? Number.POSITIVE_INFINITY) -
      (b.customisation?.sortOrder ?? Number.POSITIVE_INFINITY)
  );

  // Dedupe identical submit buttons by (name, value). Kratos can return
  // duplicates in some flow states — observed on verification's `sent_email`
  // state where the `link` method emits two byte-identical "Continue" submits.
  // Rendering both produces a confusing duplicate button; one is enough.
  const seenSubmits = new Set<string>();
  groups.submit = groups.submit.filter(node => {
    const key = `${node.name}|${node.value}`;
    if (seenSubmits.has(key)) {
      return false;
    }
    seenSubmits.add(key);
    return true;
  });

  // Verification's `sent_email` state also exposes a parallel `code`-method
  // submit (name="email", value=<address>, label "Resend code") alongside the
  // link-method submit. Both functionally just re-send a verification email;
  // we keep only the link-method submit. The route layer relabels it to a
  // clearer "Resend verification email" — adapter has no i18n.
  //
  // That code-method submit is also the only place Kratos names the address
  // when a sign-in with an unverified email redirects here: the link-method
  // email field arrives empty. Carry the address over so the person can resend
  // without typing it again.
  if (flowType === 'verification') {
    const address = groups.submit.find(node => node.name === 'email')?.value;
    if (address) {
      groups.rest = groups.rest.map(node =>
        node.name === 'email' && !node.value ? { ...node, value: address } : node
      );
    }
    groups.submit = groups.submit.filter(node => node.name === 'method');
  }

  return {
    flowType,
    state: (flow as { state?: string }).state,
    action: flow.ui.action,
    method: flow.ui.method?.toUpperCase() === 'GET' ? 'GET' : 'POST',
    // Drop Kratos's generic flow-level `info` notices on login / registration
    // (e.g. "Please choose a credential to authenticate yourself with") — they
    // are non-actionable noise. Errors and success notices are always kept, and
    // so are `info` messages Alkemio has explicit copy for: those are actionable
    // (most importantly the OIDC account-linking conflict, id 1010016, which
    // tells the user the email already belongs to another account).
    messages: options.dropFlowMessages
      ? []
      : (flow.ui.messages ?? []).map(toMessage).filter(message => {
          if (message.type !== 'info' || (flowType !== 'login' && flowType !== 'registration')) {
            return true;
          }
          return String(message.id) in kratosMessageTranslationKeys;
        }),
    acceptTerms,
    groups,
  };
}
