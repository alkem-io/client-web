import { ApolloError, gql, InMemoryCache } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const mint = vi.hoisted(() => vi.fn());
const revoke = vi.hoisted(() => vi.fn());
const notify = vi.hoisted(() => vi.fn());
const refetch = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const mutationHooks = vi.hoisted(() => ({
  mint: vi.fn((_options?: unknown) => [mint, { loading: false }]),
  revoke: vi.fn((_options?: unknown) => [revoke, { loading: false }]),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { exists: (key: string) => key.startsWith('apollo.errors.userMessages.') },
  }),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeMcpApiKeysQuery: () => ({
    data: { viewer: { actor: { id: 'viewer-actor' }, apiKeys: [] } },
    loading: false,
    error: undefined,
    refetch,
  }),
  useNativeMintMcpApiKeyMutation: mutationHooks.mint,
  useNativeRevokeMcpApiKeyMutation: mutationHooks.revoke,
}));

import useMcpApiKeys from './useMcpApiKeys';

describe('useMcpApiKeys', () => {
  it('keeps the signed-in foundation in Apollo after reading keys and authentication methods', async () => {
    const { NativeMcpApiKeysDocument, UserSecurityAuthenticationMethodsDocument } = await vi.importActual<
      typeof import('@/core/apollo/generated-v2/apollo-hooks')
    >('@/core/apollo/generated-v2/apollo-hooks');
    const foundation = gql`
      query SecurityFoundation {
        viewer {
          id
          actor { id url }
          session { authenticated }
        }
      }
    `;
    const cache = new InMemoryCache({ possibleTypes: { Actor: ['User'] } });
    const actor = { __typename: 'User', id: 'viewer-actor' };
    const viewer = { __typename: 'Viewer', id: actor.id, actor };
    const initialViewer = {
      ...viewer,
      actor: { ...actor, url: '/user/viewer' },
      session: { __typename: 'SessionInfo', authenticated: true },
    };
    cache.writeQuery({ query: foundation, data: { viewer: initialViewer } });
    cache.writeQuery({ query: NativeMcpApiKeysDocument, data: { viewer: { ...viewer, apiKeys: [] } } });
    cache.writeQuery({
      query: UserSecurityAuthenticationMethodsDocument,
      data: { viewer: { ...viewer, actor: { ...actor, credentialTypes: ['password'], oidcProviders: [] } } },
    });
    expect(cache.readQuery({ query: foundation })).toEqual({ viewer: initialViewer });
  });

  it('keeps the mint plaintext out of Apollo', () => {
    renderHook(() => useMcpApiKeys());

    expect(mutationHooks.mint).toHaveBeenCalledWith(
      expect.objectContaining({ fetchPolicy: 'no-cache', context: { skipGlobalErrorHandler: true } })
    );
    expect(mutationHooks.revoke).toHaveBeenCalled();
    expect(mutationHooks.revoke.mock.calls[0][0]).toBeUndefined();
  });

  it('shows a refused revoke without opening the replacement dialog', async () => {
    revoke.mockRejectedValueOnce(
      new ApolloError({ graphQLErrors: [{ message: 'forbidden', extensions: { code: 'FORBIDDEN' } }] })
    );
    const { result } = renderHook(() => useMcpApiKeys());

    await act(async () => {
      await result.current.revokeKey(
        {
          id: 'existing',
          name: 'Search',
          operations: ['read'],
          createdDate: new Date(),
          status: 'active',
          expiresAt: undefined,
          lastUsedAt: undefined,
          lastUsedFromIp: undefined,
        },
        { recreate: true }
      );
    });
    expect(notify).toHaveBeenCalledWith(expect.any(String), 'error', undefined);
    expect(result.current.createDialogOpen).toBe(false);
    expect(result.current.revokingId).toBeUndefined();
  });

  it("shows the server's reason for a refused create in the dialog", async () => {
    mint.mockRejectedValueOnce(
      new ApolloError({
        graphQLErrors: [
          {
            message: 'Too many keys',
            extensions: { code: 'OPERATION_NOT_ALLOWED', userMessage: 'userMessages.operations.operationNotAllowed' },
          } as never,
        ],
      })
    );
    const { result } = renderHook(() => useMcpApiKeys());

    await act(async () => {
      await result.current.createKey({ name: 'k', operations: ['read'], expiresAt: undefined });
    });

    expect(result.current.createError).toBe('apollo.errors.userMessages.operations.operationNotAllowed Too many keys');
  });

  it('uses the viewer actor, reveals the plaintext once and revokes by key id', async () => {
    const expiresAt = new Date('2030-01-03T00:00:00Z');
    const key = {
      id: 'issued-key',
      name: 'Search',
      description: 'Read resources',
      scopes: ['read'],
      createdAt: '2026-12-01T09:30:00Z',
      status: 'ACTIVE',
    };
    mint.mockResolvedValueOnce({ data: { mintApiKey: { plaintext: 'fixture-key', key } } });
    revoke.mockResolvedValueOnce({ data: { revokeApiKey: { id: key.id, status: 'REVOKED' } } });
    const { result } = renderHook(() => useMcpApiKeys());

    await act(async () => {
      await result.current.createKey({ name: key.name, description: key.description, operations: ['read'], expiresAt });
    });
    expect(mint).toHaveBeenLastCalledWith({
      variables: {
        input: {
          actor: 'viewer-actor',
          name: key.name,
          description: key.description,
          scopes: ['read'],
          expiresAt: expiresAt.toISOString(),
        },
      },
    });
    expect(result.current.revealData).toMatchObject({
      apiKey: 'fixture-key',
      key: { id: key.id, description: key.description, operations: ['read'], createdDate: new Date(key.createdAt) },
    });
    const issued = result.current.revealData?.key;
    if (!issued) throw new Error('expected key metadata');
    act(() => result.current.closeReveal());
    expect(result.current.revealData).toBeUndefined();
    expect(result.current.interruptedRevealKeyId).toBe(key.id);

    await act(async () => {
      await result.current.revokeKey(issued, { recreate: true });
    });
    expect(revoke).toHaveBeenLastCalledWith({ variables: { id: key.id } });
    expect(result.current.interruptedRevealKeyId).toBeUndefined();
    expect(result.current.createDialogOpen).toBe(true);
  });
});
