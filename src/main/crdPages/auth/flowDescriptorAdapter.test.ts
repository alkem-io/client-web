import type { UiNode, VerificationFlow } from '@ory/kratos-client';
import { describe, expect, it } from 'vitest';
import {
  aal2LoginFlow,
  enrolledSecondFactorSettingsFlow,
  passkeyLoginFlow,
  secondFactorSettingsFlow,
  WEBAUTHN_LOGIN_OPTIONS,
  WEBAUTHN_REGISTRATION_OPTIONS,
} from './__fixtures__/secondFactorFlows';
import { flowDescriptorAdapter } from './flowDescriptorAdapter';

const names = (nodes: { name: string }[]) => nodes.map(node => node.name);

describe('flowDescriptorAdapter — second factor', () => {
  it('buckets an aal2 login flow into the totp, lookupSecret and webauthn groups, none under default', () => {
    const { groups } = flowDescriptorAdapter(aal2LoginFlow, 'login');

    expect(names(groups.totp.inputs)).toEqual(['totp_code']);
    expect(groups.totp.submits).toEqual([expect.objectContaining({ name: 'method', value: 'totp' })]);
    expect(names(groups.lookupSecret.inputs)).toEqual(['lookup_secret']);
    expect(groups.lookupSecret.submits).toEqual([expect.objectContaining({ name: 'method', value: 'lookup_secret' })]);
    expect(groups.webauthn.triggers).toEqual([
      expect.objectContaining({
        name: 'webauthn_login_trigger',
        trigger: 'oryWebAuthnLogin',
        value: WEBAUTHN_LOGIN_OPTIONS,
      }),
    ]);

    expect(groups.default).toEqual([]);
    expect(groups.rest).toEqual([]);
    expect(groups.submit).toEqual([]);
    expect(groups.passkey).toEqual([]);
    expect(names(groups.hidden)).toEqual(['csrf_token', 'identifier', 'webauthn_login']);
  });

  it('emits the image and text nodes of a settings flow', () => {
    const { groups } = flowDescriptorAdapter(secondFactorSettingsFlow, 'settings', { keepSecondFactor: true });

    expect(groups.totp.images).toEqual([
      { src: 'data:image/png;base64,iVBORw0KGgo=', alt: 'Authenticator app QR code', width: 256, height: 256 },
    ]);
    expect(groups.totp.texts).toEqual([expect.objectContaining({ id: 'totp_secret_key', text: 'JBSWY3DPEHPK3PXP' })]);
    expect(names(groups.totp.inputs)).toEqual(['totp_code']);
    expect(groups.lookupSecret.texts).toEqual([
      expect.objectContaining({ id: 'lookup_secret_codes', text: 'abcd1234, efgh5678' }),
    ]);
    expect(names(groups.lookupSecret.submits)).toEqual([
      'lookup_secret_regenerate',
      'lookup_secret_reveal',
      'lookup_secret_confirm',
      'lookup_secret_disable',
    ]);
    expect(names(groups.webauthn.inputs)).toEqual(['webauthn_register_displayname']);
    expect(groups.webauthn.triggers).toEqual([
      expect.objectContaining({
        name: 'webauthn_register_trigger',
        trigger: 'oryWebAuthnRegistration',
        value: WEBAUTHN_REGISTRATION_OPTIONS,
      }),
    ]);
    expect(names(groups.hidden)).toContain('webauthn_register');
  });

  it('carries the label context of a security key removal', () => {
    const { groups } = flowDescriptorAdapter(enrolledSecondFactorSettingsFlow, 'settings', { keepSecondFactor: true });

    expect(groups.totp.submits).toEqual([expect.objectContaining({ name: 'totp_unlink', value: 'true' })]);
    expect(groups.webauthn.submits).toEqual([
      expect.objectContaining({
        name: 'webauthn_remove',
        value: 'key-1',
        labelContext: expect.objectContaining({ display_name: 'Blue key' }),
      }),
    ]);
  });

  it('strips the second-factor groups from a settings flow unless asked to keep them', () => {
    const { groups } = flowDescriptorAdapter(secondFactorSettingsFlow, 'settings', { keepPasskeys: true });

    expect(groups.totp.inputs).toEqual([]);
    expect(groups.totp.images).toEqual([]);
    expect(groups.lookupSecret.texts).toEqual([]);
    expect(groups.webauthn.triggers).toEqual([]);
    expect(names(groups.passkey)).toEqual(['passkey_create_data']);
  });

  it('keeps the native removal submit only for Settings with passkey management', () => {
    const removal = {
      type: 'input' as const,
      group: 'passkey' as const,
      attributes: {
        node_type: 'input' as const,
        type: 'submit' as const,
        name: 'passkey_remove',
        value: 'saved-passkey',
        disabled: false,
      },
      messages: [],
      meta: {},
    };
    const flow = {
      ...secondFactorSettingsFlow,
      ui: { ...secondFactorSettingsFlow.ui, nodes: [...secondFactorSettingsFlow.ui.nodes, removal] },
    };

    const { groups } = flowDescriptorAdapter(flow, 'settings', { keepPasskeys: true });
    expect(groups.submit).toContainEqual(expect.objectContaining({ name: 'passkey_remove', value: 'saved-passkey' }));
    expect(names(groups.passkey)).toEqual(['passkey_create_data']);
    expect(names(flowDescriptorAdapter(flow, 'settings').groups.submit)).not.toContain('passkey_remove');
    expect(names(flowDescriptorAdapter(flow, 'login').groups.submit)).not.toContain('passkey_remove');
  });

  it('keeps a passkey login flow in the passkey group only', () => {
    const { groups } = flowDescriptorAdapter(passkeyLoginFlow, 'login');

    expect(groups.passkey).toEqual([
      expect.objectContaining({ name: 'passkey_login_trigger', trigger: 'oryPasskeyLogin' }),
    ]);
    expect(groups.webauthn.triggers).toEqual([]);
    expect(groups.totp.inputs).toEqual([]);
    expect(groups.lookupSecret.inputs).toEqual([]);
  });
});

describe('flowDescriptorAdapter — verification', () => {
  const node = (group: string, name: string, type: string, value?: string): UiNode =>
    ({
      type: 'input',
      group,
      attributes: { node_type: 'input', name, type, value, disabled: false },
      messages: [],
      meta: {},
    }) as unknown as UiNode;

  const verificationFlow = (emailFieldValue?: string) =>
    ({
      id: 'verification-flow',
      type: 'browser',
      state: 'sent_email',
      ui: {
        action: 'https://example.test/self-service/verification?flow=verification-flow',
        method: 'POST',
        nodes: [
          node('default', 'csrf_token', 'hidden', 'token'),
          node('link', 'email', 'email', emailFieldValue),
          node('link', 'method', 'submit', 'link'),
          node('code', 'email', 'submit', 'new@example.test'),
        ],
      },
    }) as unknown as VerificationFlow;

  // Kratos v26.2.0 redirects a sign-in with an unverified address to a
  // verification flow whose email field is empty; only the code-method resend
  // submit names the address.
  it('fills the empty email field from the address Kratos names on the resend submit', () => {
    const { groups } = flowDescriptorAdapter(verificationFlow(), 'verification');

    expect(groups.rest).toEqual([expect.objectContaining({ name: 'email', value: 'new@example.test' })]);
    expect(groups.submit).toEqual([expect.objectContaining({ name: 'method', value: 'link' })]);
  });

  it('keeps an address the email field already carries', () => {
    const { groups } = flowDescriptorAdapter(verificationFlow('typed@example.test'), 'verification');

    expect(groups.rest).toEqual([expect.objectContaining({ name: 'email', value: 'typed@example.test' })]);
  });
});
