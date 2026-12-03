import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { ResolveState } from '@/core/apollo/generated-v2/graphql-schema';
import useVcConversion from './useVcConversion';

const mockNotify = vi.fn();
const mockConvertMutation = vi.fn();
const mockSourceQuery = vi.fn();
const spaceAgent = {
  id: 'vc-1',
  knowledgeKind: 'space',
  knowledge: { id: 'space-1', about: { displayName: 'Source Space' } },
};

let mockResolveData: Record<string, unknown> | undefined;
let mockVcData: Record<string, unknown> | undefined;

vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => mockNotify }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({
  useServerErrorMessage: () => (error: unknown, fallback: string) =>
    error instanceof ApolloError ? `server: ${error.graphQLErrors[0]?.message}` : fallback,
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2VcConversionUrlResolveQuery: () => ({ data: mockResolveData, loading: false }),
  useV2VcConversionLookupQuery: () => ({ data: mockVcData, loading: false }),
  useV2VcConversionSourceSpaceCalloutsQuery: (options: unknown) => mockSourceQuery(options),
  useV2ConvertAgentKnowledgeMutation: () => [mockConvertMutation, { loading: false }],
}));

function resolveAgent(node = { id: spaceAgent.id, entityType: 'virtual_contributor' }) {
  mockResolveData = { resolve: { state: ResolveState.Ok, node, remainder: [] } };
}

describe('useVcConversion', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockResolveData = undefined;
    mockVcData = undefined;
    mockSourceQuery.mockReturnValue({ loading: false });
    mockConvertMutation.mockResolvedValue({ data: {} });
  });

  test('returns no error in initial state', () => {
    const { result } = renderHook(useVcConversion);
    expect(result.current.error).toBeUndefined();
    expect(result.current.isSpaceBased).toBe(false);
  });

  test('uses the resolver refusal and rejects a different entity type', () => {
    mockResolveData = { resolve: { state: ResolveState.NotFound } };
    const { result, rerender } = renderHook(useVcConversion);
    expect(result.current.error).toBe('pages.admin.vcConversion.urlNotFound');
    resolveAgent({ id: 'different', entityType: 'user' });
    rerender();
    expect(result.current.error).toBe('pages.admin.vcConversion.urlNotVc');
  });

  test('reads the selected space count and sends the native conversion', async () => {
    resolveAgent();
    mockVcData = { node: spaceAgent };
    mockSourceQuery.mockReturnValue({ data: { spacePosts: { totalCount: 3 } }, loading: false });
    const { result } = renderHook(useVcConversion);
    expect(result.current.isSpaceBased).toBe(true);
    expect(result.current.sourceSpaceName).toBe('Source Space');
    expect(result.current.calloutCount).toBe(3);
    expect(mockSourceQuery).toHaveBeenLastCalledWith({ variables: { space: 'space-1' }, skip: false });

    await act(() => result.current.handleConvert());

    expect(mockConvertMutation).toHaveBeenLastCalledWith({
      variables: { agent: spaceAgent.id },
      context: { skipGlobalErrorHandler: true },
    });
    expect(result.current.vc).toBeUndefined();
  });

  test.each(['knowledge_base', 'other'])('skips the space reader for %s', knowledgeKind => {
    resolveAgent();
    mockVcData = { node: { id: spaceAgent.id, knowledgeKind } };
    const { result } = renderHook(useVcConversion);
    expect(result.current.isAlreadyConverted).toBe(knowledgeKind === 'knowledge_base');
    expect(result.current.isSpaceBased).toBe(false);
    expect(mockSourceQuery).toHaveBeenLastCalledWith(expect.objectContaining({ skip: true }));
  });

  test.each([
    [{ code: 'VALIDATION', details: { code: 'FORM_TRANSFER_NOT_ALLOWED' } }, 'pages.admin.vcConversion.formNotAllowed'],
    [{ code: 'CONFLICT' }, 'server: refused'],
  ])('shows the specific server refusal once', async (extensions, message) => {
    resolveAgent();
    mockVcData = { node: spaceAgent };
    mockConvertMutation.mockRejectedValueOnce(
      new ApolloError({ graphQLErrors: [new GraphQLError('refused', { extensions })] })
    );
    const { result } = renderHook(useVcConversion);
    await act(() => result.current.handleConvert());
    expect(mockNotify).toHaveBeenCalledExactlyOnceWith(message, 'error');
  });
});
