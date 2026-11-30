import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { beforeEach, expect, test, vi } from 'vitest';
import { useFlowReplaceFlow } from './useFlowReplaceFlow';

const { applyTemplate, clearSelection, notify, logError } = vi.hoisted(() => ({
  applyTemplate: vi.fn(),
  clearSelection: vi.fn(),
  notify: vi.fn(),
  logError: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { exists: () => false, language: 'en' } }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useSpaceApplyFlowTemplateMutation: () => [applyTemplate],
}));
vi.mock('@/core/logging/sentry/log', () => ({ error: logError }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/main/crdPages/templates/spaceTemplates/useSpaceTemplatePicker', () => ({
  useSpaceTemplatePicker: () => ({ selectedTemplateId: 'template', clearSelection }),
}));

const renderFlow = (onApplyComplete: () => Promise<void>) =>
  renderHook(() =>
    useFlowReplaceFlow({ spaceId: 'space', levelZeroSpaceId: 'root', accountId: 'account', onApplyComplete })
  );

beforeEach(() => {
  vi.resetAllMocks();
  applyTemplate.mockResolvedValue({ data: { applyTemplate: { node: { id: 'space' } } } });
});

test.each([
  { addCallouts: true, deleteExistingCallouts: false, mode: 'add' },
  { addCallouts: true, deleteExistingCallouts: true, mode: 'replace' },
  { addCallouts: false, deleteExistingCallouts: false, mode: 'flow' },
  { addCallouts: false, deleteExistingCallouts: true, mode: 'delete' },
])('sends one $mode apply on confirmation', async ({ addCallouts, deleteExistingCallouts, mode }) => {
  const onApplyComplete = vi.fn().mockResolvedValue(undefined);
  const { result } = renderFlow(onApplyComplete);
  expect(applyTemplate).not.toHaveBeenCalled();

  await act(() => result.current.onApplyConfirm({ addCallouts, deleteExistingCallouts }));

  expect(applyTemplate.mock.calls).toEqual([[{ variables: { space: 'space', template: 'template', mode } }]]);
  expect(clearSelection).toHaveBeenCalledOnce();
  expect(onApplyComplete).toHaveBeenCalledOnce();
  expect(result.current.importing).toBe(false);
});

test('reports an application refusal without a second mutation or a reload', async () => {
  applyTemplate.mockRejectedValueOnce(new Error('Forbidden'));
  const onApplyComplete = vi.fn().mockResolvedValue(undefined);
  const { result } = renderFlow(onApplyComplete);

  await act(() => result.current.onApplyConfirm({ addCallouts: true, deleteExistingCallouts: true }));

  expect(applyTemplate).toHaveBeenCalledOnce();
  expect(onApplyComplete).not.toHaveBeenCalled();
  expect(notify).toHaveBeenCalledWith('layout.replaceFlow.error', 'error');
  expect(result.current.importing).toBe(false);
});

// Upstream #10654 ("leaves a refused replace to the global error handler, which shows the server's reason"): the native
// client has no global error link, so the hook reports the refusal itself, with the server's reason.
test("shows a refused replace with the server's reason", async () => {
  applyTemplate.mockRejectedValueOnce(
    new ApolloError({
      graphQLErrors: [new GraphQLError('Something failed', { extensions: { code: 'OPERATION_NOT_ALLOWED' } })],
    })
  );
  const { result } = renderFlow(vi.fn().mockResolvedValue(undefined));

  await act(() => result.current.onApplyConfirm({ addCallouts: true, deleteExistingCallouts: false }));

  expect(notify).toHaveBeenCalledOnce();
  expect(notify).toHaveBeenCalledWith('apollo.errors.generic-with-code Something failed', 'error');
});
