import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import useChangeUserEmail from './useChangeUserEmail';

const changeEmail = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeAdminChangeEmailMutation: () => [changeEmail, { loading: false }],
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => (opts ? `${key}:${JSON.stringify(opts)}` : key),
  }),
}));
const notify = vi.fn();
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({
  useServerErrorMessage: () => (_error: unknown, fallback: string) => fallback,
}));

const request = {
  newEmail: 'new@example.test',
  reason: ' Support ticket ',
  approver: { name: ' Ann ', role: ' Support ', organization: ' ' },
};

beforeEach(() => vi.clearAllMocks());

describe('useChangeUserEmail on server-go', () => {
  test('sends adminChangeEmail and reports the completed login email', async () => {
    changeEmail.mockResolvedValue({
      data: { adminChangeEmail: { status: 'COMPLETED', user: { id: 'user-1', email: 'new@example.test' } } },
    });
    const { result } = renderHook(() => useChangeUserEmail('user-1'));
    let ok = false;
    await act(async () => {
      ok = await result.current.changeEmail(request);
    });
    expect(changeEmail).toHaveBeenCalledWith({
      variables: {
        user: 'user-1',
        email: 'new@example.test',
        reason: 'Support ticket',
        approver: { name: 'Ann', role: 'Support', organization: undefined },
      },
    });
    expect(ok).toBe(true);
    expect(notify).toHaveBeenCalledWith(
      'pages.admin.users.emailChange.success:{"email":"new@example.test"}',
      'success'
    );
    expect(result.current.errorMessage).toBeUndefined();
  });

  test('a pending outcome is reported as pending until the identity provider confirms it (FC-I2), not as completed', async () => {
    changeEmail.mockResolvedValue({ data: { adminChangeEmail: { status: 'PENDING', user: null } } });
    const { result } = renderHook(() => useChangeUserEmail('user-1'));
    let ok = false;
    await act(async () => {
      ok = await result.current.changeEmail(request);
    });
    expect(ok).toBe(true);
    expect(notify).toHaveBeenCalledWith('pages.admin.users.emailChange.pending', 'info');
    expect(notify).not.toHaveBeenCalledWith(expect.stringContaining('emailChange.success'), 'success');
    expect(result.current.errorMessage).toBeUndefined();
  });
});
