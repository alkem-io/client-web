import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import useTransferCallout from './useTransferCallout';

const mockNotify = vi.fn();
const mockHandleApolloError = vi.fn();
const mockTransfer = vi.fn();
const source = { id: 'post-1', entityType: 'post' };
const target = { id: 'space-2', entityType: 'space' };
const resolve = (
  node: { id: string; entityType: string },
  ancestors: { entityType: string }[] = [],
  remainder: string[] = []
) => ({
  state: 'OK',
  remainder,
  node,
  ancestors,
});
const routes = new Map([
  ['/source', resolve(source, [{ entityType: 'platform' }, { entityType: 'space' }])],
  ['/target', resolve(target)],
  ['/response', resolve({ id: 'response-1', entityType: 'post' }, [{ entityType: 'space' }, source])],
  ['/hidden-parent', resolve(source)],
]);

vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => mockNotify }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({
  useApolloErrorHandler: () => mockHandleApolloError,
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeCalloutTransferRouteQuery: ({ variables, skip }: { variables: { url: string }; skip: boolean }) => {
    const path = new URL(variables.url || '/', globalThis.location.origin).pathname;
    if (skip) return { loading: false };
    const route = routes.get(path) ?? resolve(source, [{ entityType: 'space' }], ['wrong']);
    return { data: { resolve: route }, loading: false };
  },
  useNativeTransferCalloutMutation: () => [mockTransfer, { loading: false }],
}));

const rejectWith = (details: unknown) =>
  new ApolloError({
    graphQLErrors: [new GraphQLError('rejected', { extensions: { code: 'VALIDATION', details } })],
  });

beforeEach(() => {
  vi.resetAllMocks();
});

function openTransfer() {
  const { result } = renderHook(() => useTransferCallout());
  act(() => {
    result.current.handleCalloutSubmit('/source');
    result.current.handleSpaceSubmit('/target');
  });
  return result;
}

describe('useTransferCallout', () => {
  test('moves the resolved Post to the resolved Space and accepts a result with no visible post', async () => {
    mockTransfer.mockResolvedValue({ data: { movePost: { __typename: 'MovePostResult' } } });
    const result = openTransfer();
    await act(() => result.current.handleTransfer());
    expect(mockTransfer).toHaveBeenCalledWith({
      variables: { id: source.id, parent: target.id },
      context: { skipGlobalErrorHandler: true },
    });
    expect(result.current.callout).toBeUndefined();
    expect(result.current.space).toBeUndefined();
  });

  test('a Form rejection shows its own translated reason and keeps both selections', async () => {
    mockTransfer.mockRejectedValue(rejectWith({ code: 'FORM_TRANSFER_NOT_ALLOWED' }));
    const result = openTransfer();
    await act(() => result.current.handleTransfer());
    expect(mockNotify).toHaveBeenCalledWith('pages.admin.transferCallout.formNotAllowed', 'error');
    expect(mockHandleApolloError).not.toHaveBeenCalled();
    expect(result.current.callout).toEqual(source);
    expect(result.current.space).toEqual(target);
  });

  test('other refusals use the Apollo handler', async () => {
    const error = rejectWith(undefined);
    mockTransfer.mockRejectedValue(error);
    const result = openTransfer();
    await act(() => result.current.handleTransfer());
    expect(mockHandleApolloError).toHaveBeenCalledWith(error);
    expect(mockNotify).not.toHaveBeenCalled();
  });

  test('does not transfer for a partially resolved URL or a non-Space destination', async () => {
    const result = openTransfer();
    act(() => {
      result.current.handleCalloutSubmit('/incomplete');
      result.current.handleSpaceSubmit('/source');
    });
    expect(result.current.calloutError).toBe('pages.admin.transferCallout.urlNotCallout');
    expect(result.current.spaceError).toBe('pages.admin.transferCallout.urlNotSpace');
    await act(() => result.current.handleTransfer());
    expect(mockTransfer).not.toHaveBeenCalled();
  });

  test.each(['/response', '/hidden-parent'])(
    'does not transfer a post at %s without a visible non-post parent',
    async path => {
      const result = openTransfer();
      act(() => result.current.handleCalloutSubmit(path));
      expect(result.current.calloutError).toBe('pages.admin.transferCallout.urlNotCallout');
      expect(result.current.callout).toBeUndefined();
      expect(result.current.space).toEqual(target);
      await act(() => result.current.handleTransfer());
      expect(mockTransfer).not.toHaveBeenCalled();
    }
  );
});
