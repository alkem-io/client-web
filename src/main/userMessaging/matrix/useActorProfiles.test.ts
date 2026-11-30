import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({ query: vi.fn() }));

vi.mock('@apollo/client', () => ({ useApolloClient: () => ({ query: harness.query }) }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({ MessageAuthorFacesDocument: {} }));

import { useActorProfiles } from './useActorProfiles';

const actor = (n: number) => `00000000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`;

const response = (...ids: string[]) => ({
  data: {
    actors: {
      edges: ids.map(id => ({
        node: {
          id,
          about: {
            displayName: 'Former Member',
            avatar: [{ namespace: 'profile', name: 'avatar', value: { file_id: 'avatar' } }],
          },
        },
      })),
    },
  },
});

beforeEach(() => harness.query.mockReset());

describe('useActorProfiles', () => {
  it('batches unique UUIDs and only asks for newly seen authors', async () => {
    const first = actor(1);
    const second = actor(2);
    const later = actor(3);
    harness.query.mockResolvedValueOnce(response(first, second)).mockResolvedValueOnce(response(later));

    const { result, rerender } = renderHook(({ ids }) => useActorProfiles(ids), {
      initialProps: { ids: [first, 'not-an-actor-id', second, first] },
    });

    await waitFor(() => expect(result.current.size).toBe(2));
    expect(result.current.get(first)).toEqual({
      displayName: 'Former Member',
      avatarUri: '/api/files/avatar',
    });
    expect(harness.query.mock.calls.map(([request]) => request.variables)).toEqual([{ ids: [first, second] }]);

    rerender({ ids: [second, first, later] });
    await waitFor(() => expect(result.current.has(later)).toBe(true));
    rerender({ ids: [first, later, second] });
    expect(harness.query.mock.calls.map(([request]) => request.variables)).toEqual([
      { ids: [first, second] },
      { ids: [later] },
    ]);
  });

  it('keeps visible profiles when some requested authors are unavailable', async () => {
    const denied = actor(1);
    const visible = actor(2);
    const unknown = actor(3);
    const unnamed = actor(4);
    const found = response(visible);
    harness.query.mockResolvedValue({
      data: {
        actors: {
          edges: [...found.data.actors.edges, { node: { id: unnamed, about: null } }],
        },
      },
    });

    const { result, rerender } = renderHook(({ ids }) => useActorProfiles(ids), {
      initialProps: { ids: [denied, visible, unknown, unnamed] },
    });

    await waitFor(() => expect(result.current.has(visible)).toBe(true));
    expect([...result.current.keys()]).toEqual([visible]);
    rerender({ ids: [unknown, unnamed, denied, visible] });
    expect(harness.query).toHaveBeenCalledTimes(1);
  });

  it('keeps separate batches within the server limit and a failed batch leaves the others usable', async () => {
    const ids = Array.from({ length: 501 }, (_, index) => actor(index + 1));
    harness.query.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(response(ids[500]));

    const { result } = renderHook(() => useActorProfiles(ids));

    await waitFor(() => expect([...result.current.keys()]).toEqual([ids[500]]));
    expect(harness.query.mock.calls.map(([request]) => request.variables)).toEqual([
      { ids: ids.slice(0, 500) },
      { ids: ids.slice(500) },
    ]);
  });

  it("names each actor's kind from its directory node type, and leaves an unnamed type without a kind", async () => {
    const [user, organization, agent, other] = [actor(1), actor(2), actor(3), actor(4)];
    const found = response(user, organization, agent, other);
    const typenames = ['User', 'Organization', 'Agent', 'GenericActor'];
    const edges = found.data.actors.edges.map(({ node }, index) => ({
      node: { ...node, __typename: typenames[index] },
    }));
    harness.query.mockResolvedValueOnce({ data: { actors: { edges } } });

    const { result } = renderHook(() => useActorProfiles([user, organization, agent, other]));

    await waitFor(() => expect(result.current.size).toBe(4));
    expect([user, organization, agent, other].map(id => result.current.get(id)?.kind)).toEqual([
      'USER',
      'ORGANIZATION',
      'VIRTUAL_CONTRIBUTOR',
      undefined,
    ]);
  });

  it('sends no request when there are no actor IDs', () => {
    const { result } = renderHook(() => useActorProfiles([]));
    expect(harness.query).not.toHaveBeenCalled();
    expect(result.current.size).toBe(0);
  });

  it('adds canonical links to the existing batch for comment authors', async () => {
    const ids = [actor(1), actor(2)];
    const found = response(...ids);
    const edges = found.data.actors.edges.map(({ node }) => ({ node: { ...node, url: `/user/${node.id}` } }));
    harness.query.mockResolvedValue({ data: { actors: { edges } } });

    const { result } = renderHook(() => useActorProfiles(ids, true));

    await waitFor(() => expect(result.current.get(ids[0])?.url).toBe(`/user/${ids[0]}`));
    expect(harness.query).toHaveBeenCalledTimes(1);
    expect(harness.query.mock.calls[0][0].variables).toEqual({ ids, withUrl: true });
  });
});
