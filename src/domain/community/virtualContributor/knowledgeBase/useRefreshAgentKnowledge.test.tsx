import type { ApolloClient, NormalizedCacheObject } from '@apollo/client';
import { ApolloProvider } from '@apollo/client';
import { act, cleanup, renderHook } from '@testing-library/react';
import i18next from 'i18next';
import type { PropsWithChildren } from 'react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isNativeErrorCode, nativeErrorKey } from '@/core/apollo/hooks/nativeErrorWording';
import { createV2ApolloLifetime } from '@/core/apollo/v2/createV2ApolloClient';
import commonBg from '@/crd/i18n/common/common.bg.json';
import commonDe from '@/crd/i18n/common/common.de.json';
import commonEn from '@/crd/i18n/common/common.en.json';
import commonEs from '@/crd/i18n/common/common.es.json';
import commonFr from '@/crd/i18n/common/common.fr.json';
import commonNl from '@/crd/i18n/common/common.nl.json';
import settingsEn from '@/crd/i18n/contributorSettings/contributorSettings.en.json';
import { AlkemioGraphqlErrorCode } from '@/main/constants/errors';
import { useRefreshAgentKnowledge } from './useRefreshAgentKnowledge';

const { notify } = vi.hoisted(() => ({ notify: vi.fn() }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('graphql-ws', async importOriginal => ({
  ...(await importOriginal<typeof import('graphql-ws')>()),
  createClient: () => ({ subscribe: vi.fn(), dispose: vi.fn(), on: vi.fn() }),
}));

const catalogs = { en: commonEn, nl: commonNl, es: commonEs, bg: commonBg, de: commonDe, fr: commonFr };
const refusals = [
  [
    'KNOWLEDGE_REFRESH_PUBLIC_SPACE_REQUIRED',
    'Only public spaces can be linked for knowledge retrieval. Only public content is indexed. Choose a public space or write knowledge instead.',
  ],
  ['KNOWLEDGE_REFRESH_SOURCE_REQUIRED', 'Select a space or owned knowledge source before refreshing knowledge.'],
  ['KNOWLEDGE_REFRESH_UNSUPPORTED_ENGINE', 'This contributor engine does not support knowledge refresh.'],
] as const;
const id = '10000000-0000-4000-8000-000000000001';
let client: ApolloClient<NormalizedCacheObject>;

const setup = async (response: Record<string, unknown>, language: keyof typeof catalogs = 'en') => {
  const fetch = vi.fn(async (_input: RequestInfo | URL, _options?: RequestInit) =>
    Response.json({
      ...response,
      extensions: { requestContext: { requester: id, effective: id, anonymous: false } },
    })
  );
  vi.stubGlobal('fetch', fetch);
  const i18n = i18next.createInstance();
  await i18n.init({
    lng: language,
    fallbackLng: false,
    defaultNS: 'crd-common',
    resources: {
      [language]: { 'crd-common': catalogs[language], 'crd-contributorSettings': settingsEn },
    },
    interpolation: { escapeValue: false },
  });
  client = createV2ApolloLifetime('/api/private/graphql').getSnapshot().client;
  const wrapper = ({ children }: PropsWithChildren) => (
    <I18nextProvider i18n={i18n}>
      <ApolloProvider client={client}>{children}</ApolloProvider>
    </I18nextProvider>
  );
  return { ...renderHook(() => useRefreshAgentKnowledge(), { wrapper }), fetch };
};

beforeEach(() => {
  notify.mockReset();
  Object.defineProperty(window.navigator, 'onLine', { value: true, configurable: true });
});
afterEach(() => {
  cleanup();
  client?.stop();
  vi.unstubAllGlobals();
});

describe.each(Object.entries(catalogs))('knowledge refresh in %s', (language, catalog) => {
  it.each(refusals)('reports %s once through the native Apollo chain', async (code, english) => {
    const { result, fetch } = await setup(
      {
        errors: [
          {
            message: 'Internal refusal detail that must never appear in a toast',
            path: ['refreshAgentKnowledge'],
            extensions: { code },
          },
        ],
      },
      language as keyof typeof catalogs
    );
    await act(async () => {
      await result.current.refreshKnowledge(id);
    });

    expect(notify).toHaveBeenCalledTimes(1);
    const wording = catalog.apollo.errors[code];
    expect(wording).toBeTruthy();
    expect(wording).not.toContain('{{');
    if (language === 'en') expect(wording).toBe(english);
    else expect(wording).not.toBe(english);
    expect(notify.mock.calls).toEqual([[wording, 'error', undefined]]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toMatchObject({
      operationName: 'V2RefreshAgentKnowledge',
      variables: { id },
    });
  });
});

it.each(refusals)('recognizes %s as a native actionable code', code => {
  expect(AlkemioGraphqlErrorCode).toHaveProperty(code, code);
  expect(isNativeErrorCode(code)).toBe(true);
  expect(nativeErrorKey({ message: 'Unrelated server text', extensions: { code } })).toBe(`apollo.errors.${code}`);
});

it('keeps queue admission feedback after a successful refresh', async () => {
  const { result } = await setup({ data: { refreshAgentKnowledge: { id, __typename: 'Agent' } } });
  await act(async () => {
    await result.current.refreshKnowledge(id);
  });
  expect(notify.mock.calls).toEqual([[settingsEn.vc.bodyOfKnowledge.refreshQueued, 'success']]);
});

it('still reports an ordinary native refusal once', async () => {
  const { result } = await setup({
    errors: [{ message: 'forbidden', path: ['refreshAgentKnowledge'], extensions: { code: 'FORBIDDEN' } }],
  });
  await act(async () => {
    await result.current.refreshKnowledge(id);
  });
  expect(notify.mock.calls).toEqual([
    [commonEn.apollo.errors.userMessages.authorization.forbiddenPolicy, 'error', undefined],
  ]);
});

it('still reports a network failure once without claiming it was queued', async () => {
  const { result, fetch } = await setup({});
  fetch.mockRejectedValueOnce(new Error('Failed to fetch'));
  await act(async () => {
    await result.current.refreshKnowledge(id);
  });
  expect(notify.mock.calls).toEqual([[commonEn.apollo.errors.network.generic, 'error']]);
  expect(fetch).toHaveBeenCalledTimes(1);
});
