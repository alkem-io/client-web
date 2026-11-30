/**
 * The native language write against the real native cache (createV2Cache): setSettings replaces the whole
 * core/user_settings value, so the patch is merged into the current settings; the returned actor settings update the
 * foundation viewer, so the native current user shows the answer at once (the banner hides and, the setting being
 * stored, stays hidden after a refresh). Another user's settings are read before the write; unreadable ones refuse it.
 */
import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useV2FoundationQuery, V2FoundationDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { memberContext, memberFoundationTestData } from '@/core/foundation/foundationTestData';
import { toCurrentUserModel } from '@/domain/community/userCurrent/native/NativeCurrentUserProvider';
import { useNativeLanguageSettings } from './useNativeLanguageSettings';

const FOUNDATION_VARIABLES = { origin: 'http://localhost/', resolveHomepage: false };

// The foundation as NativeFoundationProvider observes it, on the test's cache.
vi.mock('@/core/foundation/NativeFoundationProvider', () => ({
  useNativeFoundation: () => useV2FoundationQuery({ variables: FOUNDATION_VARIABLES, fetchPolicy: 'cache-only' }),
}));

type Operation = { operationName: string; variables: Record<string, unknown> };
const OTHER_USER = '00000000-0000-0000-0000-0000000000aa';

const setup = (respond: (operation: Operation) => Record<string, unknown>) => {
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
  client.writeQuery({
    query: V2FoundationDocument,
    variables: FOUNDATION_VARIABLES,
    data: { viewer: memberFoundationTestData().viewer },
  });
  const wrapper = ({ children }: PropsWithChildren) => <ApolloProvider client={client}>{children}</ApolloProvider>;
  const hook = renderHook(
    () => {
      const save = useNativeLanguageSettings();
      const foundation = useV2FoundationQuery({ variables: FOUNDATION_VARIABLES, fetchPolicy: 'cache-only' });
      return { save, user: toCurrentUserModel(foundation.data?.viewer, false).userModel };
    },
    { wrapper }
  );
  return { ...hook, operations, client };
};

const viewerSettings = () => memberFoundationTestData().viewer.actor?.settings as Record<string, unknown>;

afterEach(() => vi.clearAllMocks());

describe('useNativeLanguageSettings', () => {
  it("writes the viewer's merged settings and the native current user reflects the answer at once", async () => {
    const { result, operations } = setup(({ operationName, variables }) => {
      expect(operationName).toBe('V2DashboardSaveUserSettings');
      return { setSettings: { __typename: 'User', id: variables.id, settings: variables.value } };
    });
    expect(result.current.user?.settings?.languageOfferAnswered).toBe(false);

    await act(async () => {
      await result.current.save(memberContext.effective, { language: 'nl', language_offer_answered: true });
    });

    expect(operations).toEqual([
      {
        operationName: 'V2DashboardSaveUserSettings',
        variables: {
          id: memberContext.effective,
          // The face goes back whole: the server splits its folded email_contact and user_contact to their facts.
          value: { ...viewerSettings(), language: 'nl', language_offer_answered: true },
        },
      },
    ]);
    // home_space and notification_sounds are carried, not clobbered.
    expect(Object.keys(operations[0].variables.value as object)).toEqual(
      expect.arrayContaining(['home_space', 'notification_sounds'])
    );
    expect(viewerSettings()).toMatchObject({ email_contact: false, user_contact: 'any_registered' });
    expect(result.current.user?.settings?.languageOfferAnswered).toBe(true);
    expect(result.current.user?.settings?.language).toBe('nl');
    expect(result.current.user?.settings?.homeSpace?.spaceID).toBe('00000000-0000-0000-0000-000000000052');
  });

  it("reads another user's settings first and merges the patch into them", async () => {
    const theirs = { dashboard: { activity_view: false }, profile_visibility: 'registered' };
    const { result, operations } = setup(({ operationName, variables }) =>
      operationName === 'V2UserSettingsFace'
        ? { node: { __typename: 'User', id: variables.id, settings: theirs, notificationPrefs: null } }
        : { setSettings: { __typename: 'User', id: variables.id, settings: variables.value } }
    );

    await act(async () => {
      await result.current.save(OTHER_USER, { language: 'de', language_offer_answered: true });
    });

    expect(operations.map(operation => operation.operationName)).toEqual([
      'V2UserSettingsFace',
      'V2DashboardSaveUserSettings',
    ]);
    expect(operations[1].variables).toEqual({
      id: OTHER_USER,
      value: { ...theirs, language: 'de', language_offer_answered: true },
    });
    // The viewer's own answer is untouched.
    expect(result.current.user?.settings?.languageOfferAnswered).toBe(false);
  });

  it("refuses to write over another user's settings it cannot read", async () => {
    const { result, operations } = setup(({ variables }) => ({
      node: { __typename: 'User', id: variables.id, settings: null, notificationPrefs: null },
    }));

    await act(async () => {
      await expect(result.current.save(OTHER_USER, { language: 'de', language_offer_answered: true })).rejects.toThrow(
        'not readable'
      );
    });

    expect(operations.map(operation => operation.operationName)).toEqual(['V2UserSettingsFace']);
  });
});
