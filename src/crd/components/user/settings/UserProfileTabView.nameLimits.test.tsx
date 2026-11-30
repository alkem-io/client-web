import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { I18nextProvider } from 'react-i18next';
import { beforeAll, expect, it, vi } from 'vitest';
import i18n from '@/core/i18n/config';
import { UserProfileTabView } from './UserProfileTabView';
import type { UserProfileFormValues } from './UserProfileTabView.types';

vi.mock('@/crd/components/common/icons/social/BlueSky.svg?react', () => ({ default: () => null }));
vi.mock('@/crd/components/common/icons/social/GitHub.svg?react', () => ({ default: () => null }));
vi.mock('@/crd/components/common/icons/social/LinkedIn.svg?react', () => ({ default: () => null }));

const initial: UserProfileFormValues = {
  profileId: 'profile',
  displayName: 'A'.repeat(127),
  firstName: 'A'.repeat(63),
  lastName: 'A'.repeat(62),
  email: 'ada@example.test',
  phone: '',
  tagline: '',
  city: '',
  country: '',
  bio: '',
  skills: { tags: [] },
  keywords: { tags: [] },
  avatar: { id: '', uri: null, altText: null },
  references: [],
  recognizedReferences: { linkedin: null, bsky: null, github: null },
};

function Profile() {
  const [values, setValues] = useState(initial);
  return (
    <UserProfileTabView
      values={values}
      countries={[]}
      loading={false}
      uploadingAvatar={false}
      onChange={patch => setValues(value => ({ ...value, ...patch }))}
      onReferencesChange={() => undefined}
      onUpdateRecognizedReference={() => undefined}
      onUploadAvatar={() => undefined}
    />
  );
}

beforeAll(async () => {
  await i18n.changeLanguage('en');
  await i18n.loadNamespaces(['crd-contributorSettings', 'crd-common', 'crd-markdown']);
});

it('shows and enforces all three profile name limits without console errors', async () => {
  const consoleError = vi.spyOn(console, 'error');
  try {
    const user = userEvent.setup();
    render(
      <I18nextProvider i18n={i18n}>
        <Profile />
      </I18nextProvider>
    );

    for (const [label, field, limit] of [
      ['Display Name', 'displayName', 128],
      ['First Name', 'firstName', 64],
      ['Last Name', 'lastName', 63],
    ] as const) {
      const input = await screen.findByRole('textbox', { name: label });
      const hint = `This field must be maximum of ${limit} characters`;
      expect(input).toHaveAttribute('maxlength', String(limit));
      expect(input).toHaveAccessibleDescription(expect.stringContaining(hint));
      expect(screen.getByText(hint)).toBeVisible();
      await user.type(input, 'BC');
      expect(input).toHaveValue(`${initial[field]}B`);
    }
    expect(consoleError).not.toHaveBeenCalled();
  } finally {
    consoleError.mockRestore();
  }
});
