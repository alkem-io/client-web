import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import CrdAdminUserPage from '../CrdAdminUserPage';

/**
 * 027 — the admin user editor is reachable by roles that may READ a user record
 * and not UPDATE it. Platform Users Admin holds `[PLATFORM_USERS_ADMIN, READ,
 * READ_USER_SETTINGS, READ_USER_PII]` on another user (verified live
 * 2026-08-10) and `updateUser` is gated on UPDATE, so the form used to offer
 * every field and 403 on save. On server-go the verdict is the User face's ActorCan.update.
 */

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => (opts ? `${key}:${JSON.stringify(opts)}` : key),
  }),
}));

vi.mock('react-router-dom', () => ({ useParams: () => ({ userId: 'user-1' }) }));
vi.mock('@/main/crdPages/utils/useCityOptions', () => ({
  useCityOptions: () => ({ options: undefined, onRequest: () => {} }),
}));
vi.mock('@/core/routing/useNavigate', () => ({ default: () => vi.fn() }));
const notify = vi.fn();
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
const handleError = vi.fn();
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));

const updateProfile = vi.fn((_options: unknown) => Promise.resolve({}));
const upsertLink = vi.fn((_options: unknown) => Promise.resolve({}));
const userQueryMock = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeAdminUserQuery: () => userQueryMock(),
  useV2UpdateUserProfileMutation: () => [updateProfile, { loading: false }],
  useV2UserProfileUpsertLinkMutation: () => [upsertLink, { loading: false }],
}));

const userWith = (update: boolean | null) => ({
  data: {
    node: {
      __typename: 'User',
      id: 'user-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@alkem.io',
      phone: null,
      about: {
        __typename: 'About',
        displayName: 'Ada Lovelace',
        tagline: '',
        description: '',
        location: { city: 'London', country: 'GB', postalCode: 'N1' },
      },
      links: [
        {
          __typename: 'Link',
          id: 'link-1',
          role: 'reference',
          uri: 'https://example.test/a',
          title: 'Notes',
          description: '',
        },
        {
          __typename: 'Link',
          id: 'link-2',
          role: 'github',
          uri: 'https://github.com/ada',
          title: 'GitHub',
          description: '',
        },
      ],
      can: update === null ? null : { __typename: 'ActorCan', update },
    },
  },
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe('CrdAdminUserPage — read-only when the viewer cannot update', () => {
  test('a viewer WITH Update edits the record: fields enabled, Save offered', () => {
    userQueryMock.mockReturnValue(userWith(true));

    render(<CrdAdminUserPage />);

    expect(screen.getByRole('button', { name: 'userForm.save' })).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByDisplayValue('Ada')).not.toBeDisabled();
  });

  test('a Users Admin (READ + PII, no UPDATE) gets no Save and no editable field', () => {
    userQueryMock.mockReturnValue(userWith(false));

    render(<CrdAdminUserPage />);

    expect(screen.queryByRole('button', { name: 'userForm.save' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('userForm.readOnlyNotice');
    expect(screen.getByDisplayValue('Ada')).toBeDisabled();
    expect(screen.getByDisplayValue('Lovelace')).toBeDisabled();
  });

  test('the way off the page stays available in read-only', () => {
    userQueryMock.mockReturnValue(userWith(false));

    render(<CrdAdminUserPage />);

    expect(screen.getByRole('button', { name: 'userForm.back' })).toBeEnabled();
  });

  test('a false update verdict is treated as no permission, never as permission', () => {
    userQueryMock.mockReturnValue(userWith(false));

    render(<CrdAdminUserPage />);

    expect(screen.queryByRole('button', { name: 'userForm.save' })).not.toBeInTheDocument();
  });
});

describe('CrdAdminUserPage — saves through the native writes', () => {
  test('changed names and about go in one updateActor, location keeps its other parts, an edited link keeps its role', async () => {
    userQueryMock.mockReturnValue(userWith(true));
    render(<CrdAdminUserPage />);

    fireEvent.change(screen.getByDisplayValue('Ada'), { target: { value: 'Augusta' } });
    fireEvent.change(screen.getByDisplayValue('https://example.test/a'), {
      target: { value: 'https://example.test/b' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'userForm.save' }));

    await waitFor(() => expect(notify).toHaveBeenCalledWith('userForm.updated', 'success'), { timeout: 4000 });
    expect(updateProfile).toHaveBeenCalledWith({
      variables: { id: 'user-1', about: undefined, fields: { firstName: 'Augusta' } },
    });
    expect(upsertLink).toHaveBeenCalledTimes(1);
    expect(upsertLink).toHaveBeenCalledWith({
      variables: {
        owner: 'user-1',
        id: 'link-1',
        role: 'reference',
        uri: 'https://example.test/b',
        title: 'Notes',
        description: '',
      },
    });
  });

  test('a refused save reports the server’s reason and stays on the page', async () => {
    userQueryMock.mockReturnValue(userWith(true));
    const refusal = new Error('refused');
    updateProfile.mockRejectedValueOnce(refusal);
    render(<CrdAdminUserPage />);

    fireEvent.change(screen.getByDisplayValue('Lovelace'), { target: { value: 'Lovelacex' } });
    fireEvent.click(screen.getByRole('button', { name: 'userForm.save' }));

    await waitFor(() => expect(handleError).toHaveBeenCalledWith(refusal), { timeout: 4000 });
    expect(notify).not.toHaveBeenCalled();
  });
});
