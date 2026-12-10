import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  emptySecondFactorGroup,
  type KratosFlowDescriptor,
  type KratosMessage,
} from '@/crd/components/auth/flowDescriptor';
import { VerificationCard } from './VerificationCard';

// Mirror the other CRD auth tests: stub i18n so `t(key)` returns the key.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const descriptor = (state: string, messages: KratosMessage[] = []): KratosFlowDescriptor => ({
  flowType: 'verification',
  state,
  action: 'https://example.test/verification',
  method: 'POST',
  messages,
  groups: {
    hidden: [],
    default: [],
    password: [],
    rest: [],
    submit: [{ name: 'method', value: 'link', label: 'Resend', disabled: false }],
    oidc: [],
    passkey: [],
    totp: emptySecondFactorGroup(),
    lookupSecret: emptySecondFactorGroup(),
    webauthn: emptySecondFactorGroup(),
    anchors: [],
  },
});

describe('VerificationCard', () => {
  test('says the address is unverified when a sign-in redirect lands with no flow message', () => {
    render(<VerificationCard descriptor={descriptor('sent_email')} signInHref="/login" />);

    expect(screen.getByText('verification.unverifiedNotice')).toBeInTheDocument();
  });

  test('leaves the copy to the flow message after a resend', () => {
    const sent: KratosMessage = { id: 1080001, type: 'info', text: 'An email has been sent.' };
    render(<VerificationCard descriptor={descriptor('sent_email', [sent])} signInHref="/login" />);

    expect(screen.getByText('An email has been sent.')).toBeInTheDocument();
    expect(screen.queryByText('verification.unverifiedNotice')).not.toBeInTheDocument();
  });

  test('keeps the inbox intro on the email-entry stage', () => {
    render(<VerificationCard descriptor={descriptor('choose_method')} signInHref="/login" />);

    expect(screen.getByText('verification.intro')).toBeInTheDocument();
    expect(screen.queryByText('verification.unverifiedNotice')).not.toBeInTheDocument();
  });
});
