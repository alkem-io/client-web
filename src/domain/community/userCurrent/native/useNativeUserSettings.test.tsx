/**
 * The native whole-value settings writes and reads against the real native cache (createV2Cache). setSettings
 * replaces the whole setting, so a write is the update of the values just read; the returned values update the
 * foundation viewer, so the native current user shows the write at once. An unreadable value refuses the write.
 */
import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useV2FoundationQuery, V2FoundationDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { memberContext, memberFoundationTestData } from '@/core/foundation/foundationTestData';
import { toCurrentUserModel } from './NativeCurrentUserProvider';
import { SETTINGS_NOT_READABLE, useNativeUserSettingsFace, useNativeUserSettingsWriter } from './useNativeUserSettings';

const FOUNDATION_VARIABLES = { origin: 'http://localhost/', resolveHomepage: false };

vi.mock('@/core/foundation/NativeFoundationProvider', () => ({
  useNativeFoundation: () => useV2FoundationQuery({ variables: FOUNDATION_VARIABLES, fetchPolicy: 'cache-only' }),
}));

type Operation = { operationName: string; variables: Record<string, unknown> };
const OTHER_USER = '00000000-0000-0000-0000-0000000000aa';
const VIEWER_PREFS = {
  comment_reply: { inapp: true, email: true, push: false },
  post_published: { inapp: true, email: false, push: false },
};

const setup = (respond: (operation: Operation) => Record<string, unknown>, viewerPrefs: unknown = VIEWER_PREFS) => {
  const operations: Operation[] = [];
  const link = new ApolloLink(
    operation =>
      new Observable(observer => {
        const sent = { operationName: operation.operationName, variables: operation.variables };
        operations.push(sent);
        observer.next({ data: respond(sent) });
        observer.complete();
      })
  );
  const client = new ApolloClient({ cache: createV2Cache(), link });
  const { config, viewer } = memberFoundationTestData();
  client.writeQuery({
    query: V2FoundationDocument,
    variables: FOUNDATION_VARIABLES,
    data: {
      config,
      viewer: {
        ...viewer,
        actor: viewer.actor && { ...viewer.actor, notificationPrefs: viewerPrefs },
      },
    },
  });
  const wrapper = ({ children }: PropsWithChildren) => <ApolloProvider client={client}>{children}</ApolloProvider>;
  return { operations, wrapper };
};

describe('useNativeUserSettingsWriter — notification preferences', () => {
  it("writes the viewer's whole preferences with one purpose changed, and the foundation shows it at once", async () => {
    const { operations, wrapper } = setup(({ variables }) => ({
      setSettings: { __typename: 'User', id: variables.id, notificationPrefs: variables.value },
    }));
    const { result } = renderHook(
      () => ({
        writer: useNativeUserSettingsWriter(),
        foundation: useV2FoundationQuery({ variables: FOUNDATION_VARIABLES, fetchPolicy: 'cache-only' }),
      }),
      { wrapper }
    );

    await act(async () => {
      await result.current.writer.updateNotificationPrefs(memberContext.effective, current => ({
        ...current,
        post_published: { ...(current.post_published as object), email: true },
      }));
    });

    expect(operations).toEqual([
      {
        operationName: 'V2SaveNotificationPrefs',
        variables: {
          id: memberContext.effective,
          value: { ...VIEWER_PREFS, post_published: { inapp: true, email: true, push: false } },
        },
      },
    ]);
    expect(result.current.foundation.data?.viewer.actor?.notificationPrefs).toEqual({
      ...VIEWER_PREFS,
      post_published: { inapp: true, email: true, push: false },
    });
  });

  it('never writes preferences it has not read: one purpose alone would drop every other choice', async () => {
    const { operations, wrapper } = setup(() => ({}), null);
    const { result } = renderHook(() => useNativeUserSettingsWriter(), { wrapper });

    await act(async () => {
      await expect(
        result.current.updateNotificationPrefs(memberContext.effective, () => ({ post_published: { email: true } }))
      ).rejects.toThrow(SETTINGS_NOT_READABLE);
    });
    expect(operations).toEqual([]);
  });

  it("reads another user's preferences first and merges into them", async () => {
    const theirs = { mention: { inapp: false, email: true, push: false } };
    const { operations, wrapper } = setup(({ operationName, variables }) =>
      operationName === 'V2UserSettingsFace'
        ? { node: { __typename: 'User', id: variables.id, settings: {}, notificationPrefs: theirs } }
        : { setSettings: { __typename: 'User', id: variables.id, notificationPrefs: variables.value } }
    );
    const { result } = renderHook(() => useNativeUserSettingsWriter(), { wrapper });

    await act(async () => {
      await result.current.updateNotificationPrefs(OTHER_USER, current => ({
        ...current,
        mention: { ...(current.mention as object), inapp: true },
      }));
    });

    expect(operations.map(operation => operation.operationName)).toEqual([
      'V2UserSettingsFace',
      'V2SaveNotificationPrefs',
    ]);
    expect(operations[1].variables.value).toEqual({ mention: { inapp: true, email: true, push: false } });
  });
});

describe('useNativeUserSettingsWriter — core/user_settings', () => {
  it('merges a nested change and the native current user shows it at once', async () => {
    const { operations, wrapper } = setup(({ variables }) => ({
      setSettings: { __typename: 'User', id: variables.id, settings: variables.value },
    }));
    const { result } = renderHook(
      () => {
        const writer = useNativeUserSettingsWriter();
        const foundation = useV2FoundationQuery({ variables: FOUNDATION_VARIABLES, fetchPolicy: 'cache-only' });
        return { writer, user: toCurrentUserModel(foundation.data?.viewer, false).userModel };
      },
      { wrapper }
    );
    expect(result.current.user?.settings?.notification?.sound?.chatMessage).toBe(false);

    await act(async () => {
      await result.current.writer.updateUserSettings(memberContext.effective, current => ({
        ...current,
        notification_sounds: { ...(current.notification_sounds as object), chat_message: true },
      }));
    });

    expect(operations[0].variables.value).toEqual({
      home_space: { id: '00000000-0000-0000-0000-000000000052', auto_redirect: true },
      notification_sounds: { chat_message: true, in_app: true },
      email_contact: false,
      user_contact: 'any_registered',
    });
    expect(result.current.user?.settings?.notification?.sound?.chatMessage).toBe(true);
    expect(result.current.user?.settings?.homeSpace?.autoRedirect).toBe(true);
  });
});

describe('useNativeUserSettingsWriter — keys the face folds in', () => {
  it('sends the face back whole, email_contact and user_contact included, for the server to split to their facts', async () => {
    // The shared fixture carries the face as the server returns it (email_contact:false, user_contact).
    expect(memberFoundationTestData().viewer.actor?.settings).toMatchObject({
      email_contact: false,
      user_contact: 'any_registered',
    });
    const { operations, wrapper } = setup(({ variables }) => ({
      setSettings: { __typename: 'User', id: variables.id, settings: variables.value },
    }));
    const { result } = renderHook(() => useNativeUserSettingsWriter(), { wrapper });

    await act(async () => {
      await result.current.updateUserSettings(memberContext.effective, current => ({
        ...current,
        language_offer_answered: true,
      }));
    });

    expect(operations[0].variables.value).toEqual({
      home_space: { id: '00000000-0000-0000-0000-000000000052', auto_redirect: true },
      notification_sounds: { chat_message: false, in_app: true },
      email_contact: false,
      user_contact: 'any_registered',
      language_offer_answered: true,
    });
  });
});

describe('useNativeUserSettingsFace', () => {
  it("returns the viewer's own values from the foundation without a request", () => {
    const { operations, wrapper } = setup(() => ({}));
    const { result } = renderHook(() => useNativeUserSettingsFace(memberContext.effective), { wrapper });

    expect(result.current.notificationPrefs).toEqual(VIEWER_PREFS);
    expect(result.current.settings?.home_space).toEqual({
      id: '00000000-0000-0000-0000-000000000052',
      auto_redirect: true,
    });
    expect(result.current.loading).toBe(false);
    expect(operations).toEqual([]);
  });

  it("reads another user's values, and an unreadable one stays undefined, never a default", async () => {
    const { wrapper } = setup(({ variables }) => ({
      node: { __typename: 'User', id: variables.id, settings: { language: 'bg' }, notificationPrefs: null },
    }));
    const { result } = renderHook(() => useNativeUserSettingsFace(OTHER_USER), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.settings).toEqual({ language: 'bg' });
    expect(result.current.notificationPrefs).toBeUndefined();
  });
});
