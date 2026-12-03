/**
 * @vitest-environment jsdom
 *
 * T022 — User → Settings → Assistant tab (US4 / FR-006 / FR-018).
 *
 * The toggle list is enumerated DYNAMICALLY from Config.assistantCapabilities (an injected extra capability appears),
 * a capability is enabled exactly when it is in the user's grant (the selection over core.assistant_capabilities),
 * and a toggle replaces that selection with the full grant (setLabels). While the grant cannot be read (null
 * User.assistantCapabilities) the tab shows it unavailable and writes nothing.
 */
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CapabilityKind } from '@/core/apollo/generated-v2/graphql-schema';
import { render, screen } from '@/main/test/testUtils';
import { mapAssistantCapabilities, type PlatformCapability } from '../assistantCapabilitiesMapper';

const mockSetAssistantCapabilities = vi.fn();

// Config.assistantCapabilities as V2AssistantCapabilities returns it — note the INJECTED "moderate_content"
// capability that is NOT in any hardcoded list.
const assistantCapabilities = [
  {
    __typename: 'Capability' as const,
    name: 'search_content',
    displayName: 'Search content',
    description: 'Find content you can access.',
    kind: CapabilityKind.Read,
  },
  {
    __typename: 'Capability' as const,
    name: 'create_whiteboard',
    displayName: 'Create whiteboard',
    description: null,
    kind: CapabilityKind.WriteAdditive,
  },
  {
    __typename: 'Capability' as const,
    name: 'update_whiteboard_content',
    displayName: 'Update whiteboard',
    description: 'Change an existing whiteboard.',
    kind: CapabilityKind.WriteDestructive,
  },
  {
    __typename: 'Capability' as const,
    name: 'moderate_content',
    displayName: 'Moderate content',
    description: 'A capability added on the server after this UI shipped.',
    kind: CapabilityKind.WriteDestructive,
  },
];

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2AssistantCapabilitiesQuery: () => ({
    data: { config: { __typename: 'Config', assistantCapabilities } },
    loading: false,
    error: undefined,
  }),
  useV2SetAssistantCapabilitiesMutation: () => [mockSetAssistantCapabilities, { loading: false }],
  useV2UserAssistantCapabilitiesQuery: (options: unknown) => grantRead(options),
}));
// User.assistantCapabilities: null without READ_USER_SETTINGS on the user.
const grantRead = vi.hoisted(() => vi.fn());
const grant = (assistantCapabilities: string[] | null) => ({
  data: { node: { __typename: 'User', id: 'user-1', assistantCapabilities } },
  loading: false,
  error: undefined,
});
vi.mock('@/main/assistant/useAssistantEnabled', () => ({ useAssistantEnabled: () => true }));
vi.mock('../../../useUserPageRouteContext', () => ({
  default: () => ({ userId: 'user-1', profileUrl: '/user/jdoe' }),
}));

import CrdUserAssistantTab from '../CrdUserAssistantTab';
import { useUserAssistantTabData } from '../useUserAssistantTabData';

const capabilities: PlatformCapability[] = assistantCapabilities.map(({ __typename, ...capability }) => ({
  ...capability,
  description: capability.description ?? '',
}));

beforeEach(() => {
  mockSetAssistantCapabilities.mockReset().mockResolvedValue({ data: { setLabels: { id: 'user-1' } } });
  grantRead.mockReset().mockReturnValue(grant(null));
});

describe('CrdUserAssistantTab — the grant (User.assistantCapabilities)', () => {
  it('shows an unreadable grant as unavailable instead of default toggles, writing nothing', async () => {
    render(<CrdUserAssistantTab />);

    expect(grantRead).toHaveBeenCalledWith(expect.objectContaining({ variables: { id: 'user-1' }, skip: false }));
    expect(await screen.findByText('This content is not available yet.')).toBeInTheDocument();
    expect(screen.queryAllByRole('switch')).toHaveLength(0);
    expect(mockSetAssistantCapabilities).not.toHaveBeenCalled();
  });

  it('shows one switch per platform capability, on exactly when it is in the grant', async () => {
    grantRead.mockReturnValue(grant(['search_content']));
    render(<CrdUserAssistantTab />);

    const switches = await screen.findAllByRole('switch');
    expect(switches).toHaveLength(assistantCapabilities.length);
    expect(switches.map(element => element.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false', 'false']);
  });
});

describe('mapAssistantCapabilities — dynamic enumeration (FR-006/FR-018)', () => {
  it('lists every platform capability, an injected extra included, enabled exactly when it is in the grant', () => {
    const rows = mapAssistantCapabilities(capabilities, ['search_content', 'moderate_content'], new Map());
    expect(rows.map(row => [row.name, row.enabled, row.isWrite])).toEqual([
      ['search_content', true, false],
      ['create_whiteboard', false, true],
      ['update_whiteboard_content', false, true],
      ['moderate_content', true, true],
    ]);
  });
});

describe('useUserAssistantTabData — persist (setLabels assistant_capabilities)', () => {
  it('replaces the selection with the full grant, the toggle and the stored choices included', async () => {
    const { result } = renderHook(() =>
      useUserAssistantTabData({ userId: 'user-1', capabilities, enabled: ['search_content'] })
    );

    await act(() => result.current.onToggle('create_whiteboard', true));

    expect(mockSetAssistantCapabilities).toHaveBeenCalledWith({
      variables: { entity: 'user-1', values: ['search_content', 'create_whiteboard'] },
    });
    // The server now stores the toggle, so it stays.
    expect(result.current.overrides.get('create_whiteboard')).toBe(true);
  });

  it('rolls a refused toggle back and rethrows, so the caller shows the reason', async () => {
    const refusal = new Error('refused');
    mockSetAssistantCapabilities.mockRejectedValueOnce(refusal);
    const { result } = renderHook(() =>
      useUserAssistantTabData({ userId: 'user-1', capabilities, enabled: ['search_content'] })
    );

    await act(() => expect(result.current.onToggle('search_content', false)).rejects.toBe(refusal));

    expect(result.current.overrides.has('search_content')).toBe(false);
  });

  it('writes nothing while the grant cannot be read: a full write would invent the other choices', async () => {
    const { result } = renderHook(() => useUserAssistantTabData({ userId: 'user-1', capabilities, enabled: null }));

    await act(() => result.current.onToggle('create_whiteboard', true));

    expect(mockSetAssistantCapabilities).not.toHaveBeenCalled();
  });
});
