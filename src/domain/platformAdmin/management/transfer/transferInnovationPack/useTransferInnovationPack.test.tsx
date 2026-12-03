/** @vitest-environment jsdom */
import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { expect, it, vi } from 'vitest';
import { NativePackTransferResolveDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import useTransferInnovationPack from './useTransferInnovationPack';

const notify = vi.hoisted(() => vi.fn());
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const url = 'https://example.test/innovation-packs/example';
const wrapper = (mock: MockedResponse) =>
  function Wrapper({ children }: PropsWithChildren) {
    return <MockedProvider mocks={[mock]}>{children}</MockedProvider>;
  };

it('resolves a native pack and reports the unavailable transfer when submitted', async () => {
  const { result } = renderHook(useTransferInnovationPack, {
    wrapper: wrapper({
      request: { query: NativePackTransferResolveDocument, variables: { url } },
      result: {
        data: {
          resolve: {
            state: 'OK',
            remainder: [],
            node: {
              __typename: 'InnovationPack',
              id: 'pack-1',
              about: { displayName: 'Pack' },
              host: { __typename: 'Organization', id: 'host-1', about: { displayName: 'Provider' } },
            },
          },
        },
      },
    }),
  });
  act(() => result.current.handleResolve(url));
  await waitFor(() => expect(result.current.currentAccountName).toBe('Provider'));
  await act(async () => result.current.handleTransfer('account-1'));
  expect(notify).toHaveBeenCalledWith(NOT_AVAILABLE_YET_KEY, 'error');
  expect(result.current.pack?.id).toBe('pack-1');
});
