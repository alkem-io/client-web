/** @vitest-environment jsdom */
import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({ report: vi.fn() }));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/core/logging/sentry/log', () => ({ error: vi.fn() }));
vi.mock('../settingsTemplates/useReportTemplateFailure', () => ({ useReportTemplateFailure: () => harness.report }));
vi.mock('@/domain/collaboration/mediaGallery/useUploadMediaGalleryVisuals', () => ({
  default: () => ({ uploadMediaGalleryVisuals: vi.fn() }),
}));
vi.mock('@/main/crdPages/templates/CalloutTemplateForm', () => ({ CalloutTemplateForm: () => null }));
vi.mock('@/crd/forms/markdown/MarkdownEditor', () => ({ MarkdownEditor: () => null }));

import { TemplateKind } from '@/core/apollo/generated-v2/graphql-schema';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { useTemplatesManager } from '../useTemplatesManager';
import { nativeTemplate } from './nativeTemplateMocks';

type Template = ReturnType<typeof nativeTemplate>;

/** How long the list answer travels. The writes answer at once, so a list read can still be under way when they end. */
const LIST_TRAVEL_MS = 40;

/**
 * A server that stores templates. It answers each request from its state on arrival, as a real server does, and the
 * list answer reaches the client late.
 */
function server(seed: Template[] = [], refuseTags = false) {
  const templates = [...seed];
  const sent: string[] = [];
  let pending = 0;
  const answer = (name: string, variables: Record<string, unknown>): unknown => {
    switch (name) {
      case 'ManagedTemplates':
        return { templates: JSON.parse(JSON.stringify(templates)) };
      case 'NativeCreateManagedTemplate':
      case 'SettingsCaptureTemplate': {
        const about = variables.about as { displayName: string };
        const created = nativeTemplate(
          `created-${templates.length}`,
          variables.kind as TemplateKind,
          about.displayName
        );
        templates.push(created);
        return { createTemplate: { __typename: 'BlueprintResult', node: created, omissions: [] } };
      }
      case 'NativeUpdateManagedTemplate': {
        if (refuseTags) return undefined;
        const target = templates.find(template => template.id === variables.id);
        if (target) target.tags = variables.tags as string[];
        return {
          updateTemplate: {
            __typename: 'BlueprintResult',
            node: { __typename: 'Template', id: variables.id },
            omissions: [],
          },
        };
      }
      default:
        return undefined;
    }
  };
  const apollo = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          sent.push(operation.operationName);
          pending++;
          const data = answer(operation.operationName, operation.variables);
          const timer = setTimeout(
            () => {
              pending--;
              if (data === undefined) observer.error(new Error(`${operation.operationName} refused`));
              else {
                observer.next({ data: data as Record<string, unknown> });
                observer.complete();
              }
            },
            operation.operationName === 'ManagedTemplates' ? LIST_TRAVEL_MS : 0
          );
          return () => clearTimeout(timer);
        })
    ),
  });
  const wrapper = ({ children }: PropsWithChildren) => <ApolloProvider client={apollo}>{children}</ApolloProvider>;
  return { wrapper, sent, idle: () => pending === 0 };
}

const options = { holderKind: 'space' as const, templatesSetId: undefined, scopeId: 'space', accountId: 'account' };
const post = (tags: string[]) => ({
  type: 'post' as const,
  name: 'New template',
  description: 'Description',
  tags,
  defaultDescription: 'Text',
});

function manager(backend: ReturnType<typeof server>) {
  const { result } = renderHook(() => useTemplatesManager(options), { wrapper: backend.wrapper });
  const cards = () => result.current.categories.flatMap(category => category.templates);
  /** Waits until every request has been answered and the answers have been rendered. */
  const settled = async () => {
    await waitFor(() => expect(backend.idle()).toBe(true));
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, LIST_TRAVEL_MS * 2));
    });
    expect(backend.idle()).toBe(true);
  };
  return { result, cards, settled };
}

beforeEach(() => vi.clearAllMocks());

describe('templates manager — the card of a new template', () => {
  it('shows the tags written after the create', async () => {
    const backend = server();
    const { result, cards, settled } = manager(backend);
    await settled();

    act(() => result.current.form.openCreatePrefilled(post(['planning', 'kickoff'])));
    act(() => result.current.form.onSubmit());
    await waitFor(() => expect(result.current.form.open).toBe(false));
    await settled();

    expect(harness.report).not.toHaveBeenCalled();
    expect(cards()).toEqual([expect.objectContaining({ name: 'New template', tags: ['planning', 'kickoff'] })]);
    // One list read for the page, one after the last write: none between the create and the tags write.
    expect(backend.sent).toEqual([
      'ManagedTemplates',
      'NativeCreateManagedTemplate',
      'NativeUpdateManagedTemplate',
      'ManagedTemplates',
    ]);
  });

  it('shows a new template that has no tags', async () => {
    const backend = server();
    const { result, cards, settled } = manager(backend);
    await settled();

    act(() => result.current.form.openCreatePrefilled(post([])));
    act(() => result.current.form.onSubmit());
    await waitFor(() => expect(result.current.form.open).toBe(false));
    await settled();

    expect(cards()).toEqual([expect.objectContaining({ name: 'New template', tags: [] })]);
  });

  it('shows the new template when its tags write fails', async () => {
    const backend = server([], true);
    const { result, cards, settled } = manager(backend);
    await settled();

    act(() => result.current.form.openCreatePrefilled(post(['planning'])));
    act(() => result.current.form.onSubmit());
    await waitFor(() => expect(harness.report).toHaveBeenCalledOnce());
    await settled();

    expect(result.current.form.open).toBe(true);
    expect(cards()).toEqual([expect.objectContaining({ name: 'New template', tags: [] })]);
  });

  it('shows the tags on a duplicated template', async () => {
    const original = { ...nativeTemplate('template', TemplateKind.Space, 'Seed'), tags: ['planning'] };
    const backend = server([original]);
    const { result, cards, settled } = manager(backend);
    await settled();

    act(() => result.current.onTemplateAction('template', 'duplicate'));
    await waitFor(() => expect(backend.sent).toContain('NativeUpdateManagedTemplate'));
    await settled();

    expect(harness.report).not.toHaveBeenCalled();
    expect(cards().map(card => card.tags)).toEqual([['planning'], ['planning']]);
  });
});
