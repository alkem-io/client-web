/** @vitest-environment jsdom */
import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { expect, it, vi } from 'vitest';
import { NativeTransferResourceDocument, NativeTransferSourceDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import useTransferInnovationPack from './useTransferInnovationPack';

const notify = vi.hoisted(() => vi.fn());
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const url = 'https://example.test/innovation-packs/example';
const wrapper = (...mocks: MockedResponse[]) =>
  function Wrapper({ children }: PropsWithChildren) {
    return <MockedProvider mocks={mocks}>{children}</MockedProvider>;
  };

it('resolves a native pack and moves it using the native mutation', async () => {
  const { result } = renderHook(useTransferInnovationPack, {
    wrapper: wrapper(
      {
        request: { query: NativeTransferSourceDocument, variables: { url } },
        result: {
          data: {
            resolve: {
              state: 'OK',
              remainder: [],
              node: {
                __typename: 'InnovationPack',
                id: 'pack-1',
                about: { displayName: 'Pack' },
                host: { __typename: 'Organization', about: { displayName: 'Provider' } },
              },
            },
          },
        },
      },
      {
        request: { query: NativeTransferResourceDocument, variables: { id: 'pack-1', account: 'account-1' } },
        result: { data: { transfer: { __typename: 'InnovationPack', id: 'pack-1' } } },
      }
    ),
  });
  act(() => result.current.handleResolve(url));
  await waitFor(() => expect(result.current.currentAccountName).toBe('Provider'));
  await act(async () => result.current.handleTransfer('account-1'));
  expect(notify).toHaveBeenCalledWith('pages.admin.transferPack.successMessage', 'success');
  expect(result.current.pack).toBeUndefined();
});
