/**
 * @vitest-environment jsdom
 *
 * `useClassificationPicker` — Step A picker sources (024-classifications, qual-cw-2). Covers the
 * open-gated fetch (both source queries are skipped until the picker opens), the mapping into
 * `ClassificationPickerSource[]`, and — the one this hook can actually promise, since resolving
 * *which* id is level-zero is the caller's job (see the `useSpace()` contract documented at
 * `CrdSpaceSettingsPage.tsx`) — that whatever `levelZeroSpaceId` it is given is exactly the id the
 * Space-scoped query is sent with, unsubstituted.
 */
import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import { Kind, visit } from 'graphql';
import type { FC, PropsWithChildren } from 'react';
import { describe, expect, it } from 'vitest';
import {
  NativeLibraryClassificationTemplatesDocument,
  NativeSpaceClassificationTemplatesDocument,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type {
  ClassificationPickerTemplateFragment,
  NativeLibraryClassificationTemplatesQuery,
  NativeSpaceClassificationTemplatesQuery,
} from '@/core/apollo/generated-v2/graphql-schema';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { GlobalStateProvider } from '@/core/state/GlobalStateProvider';
import { useClassificationPicker } from './useClassificationPicker';

const template = (id: string, displayName: string): ClassificationPickerTemplateFragment => ({
  __typename: 'Template',
  id,
  kind: 'CLASSIFICATION',
  about: { __typename: 'About', displayName, description: '' },
  body: {
    __typename: 'Classification',
    id: `${id}-choices`,
    settings: { selection: 'one' },
    values: [{ __typename: 'Choice', id: `${id}-option`, value: 'Climate' }],
  },
});

const platformMock = (
  templates: ClassificationPickerTemplateFragment[],
  after?: string,
  next?: string
): MockedResponse<NativeLibraryClassificationTemplatesQuery> => ({
  request: { query: NativeLibraryClassificationTemplatesDocument, variables: after ? { after } : {} },
  result: {
    data: {
      library: {
        __typename: 'NodeConnection',
        edges: templates.map(node => ({
          __typename: 'NodeEdge',
          cursor: node.id,
          node: { ...node, __typename: 'Template' },
        })),
        pageInfo: { __typename: 'PageInfo', hasNextPage: Boolean(next), endCursor: next ?? null },
      },
    },
  },
});

const spaceScopedMock = (
  space: string,
  templates: ClassificationPickerTemplateFragment[]
): MockedResponse<NativeSpaceClassificationTemplatesQuery> => ({
  request: { query: NativeSpaceClassificationTemplatesDocument, variables: { space } },
  result: { data: { templates } },
});

const makeWrapper = (mocks: MockedResponse[]): FC<PropsWithChildren> => {
  return ({ children }) => (
    <MockedProvider mocks={mocks} cache={createV2Cache()}>
      <GlobalStateProvider>{children}</GlobalStateProvider>
    </MockedProvider>
  );
};

describe('useClassificationPicker', () => {
  it('starts closed and fetches neither source until openPicker() is called', () => {
    // No mocks provided at all — if either query fired before open, MockedProvider would
    // reject it as unmatched and this test would fail with a console error.
    const wrapper = makeWrapper([]);
    const { result } = renderHook(() => useClassificationPicker('root-space-1'), { wrapper });

    expect(result.current.open).toBe(false);
    expect(result.current.sources).toEqual([
      { key: 'platform', templates: [], loading: false },
      { key: 'space', templates: [], loading: false },
    ]);
  });

  it('on open, queries the Space-scoped half with EXACTLY the levelZeroSpaceId it was given (US1-AS7)', async () => {
    const platformTpl = template('tpl-sdgs', 'SDGs');
    const spaceTpl = template('tpl-sector', 'Sector');
    // If the hook substituted a different id (e.g. the current route's own space id instead of
    // the level-zero one passed in), MockedProvider would find no matching mock for this exact
    // variable and the space source would hang loading forever instead of resolving.
    const wrapper = makeWrapper([platformMock([platformTpl]), spaceScopedMock('root-space-1', [spaceTpl])]);
    const { result } = renderHook(() => useClassificationPicker('root-space-1'), { wrapper });

    act(() => result.current.openPicker());
    expect(result.current.open).toBe(true);

    await waitFor(() => expect(result.current.sources.every(s => !s.loading)).toBe(true));

    const platformSource = result.current.sources.find(s => s.key === 'platform');
    const spaceSource = result.current.sources.find(s => s.key === 'space');
    expect(platformSource?.templates).toEqual([
      {
        id: 'tpl-sdgs',
        displayLabel: 'SDGs',
        description: '',
        cardinality: 'SINGLE_SELECT',
        values: [{ id: 'tpl-sdgs-option', label: 'Climate' }],
      },
    ]);
    expect(spaceSource?.templates).toEqual([
      {
        id: 'tpl-sector',
        displayLabel: 'Sector',
        description: '',
        cardinality: 'SINGLE_SELECT',
        values: [{ id: 'tpl-sector-option', label: 'Climate' }],
      },
    ]);
  });

  it('keeps the first page when loading the rest of the platform catalogue', async () => {
    const wrapper = makeWrapper([
      platformMock([template('tpl-first', 'First')], undefined, 'tpl-first'),
      platformMock([template('tpl-second', 'Second')], 'tpl-first'),
    ]);
    const { result } = renderHook(() => useClassificationPicker(undefined), { wrapper });
    act(() => result.current.openPicker());

    await waitFor(() => {
      expect(result.current.sources[0].templates.map(t => t.id)).toEqual(['tpl-first', 'tpl-second']);
      expect(result.current.sources[0].loading).toBe(false);
    });
  });

  it('asks the platform library for a page the server accepts', () => {
    // The server refuses a library page above 100 items with a validation error, which leaves the
    // Platform-wide group empty and raises a toast. Larger catalogues are read page by page instead.
    let pageSize: number | undefined;
    visit(NativeLibraryClassificationTemplatesDocument, {
      Field(field) {
        if (field.name.value !== 'library') return;
        const first = field.arguments?.find(argument => argument.name.value === 'first')?.value;
        if (first?.kind === Kind.INT) pageSize = Number(first.value);
      },
    });

    expect(pageSize).toBeGreaterThanOrEqual(1);
    expect(pageSize).toBeLessThanOrEqual(100);
  });

  it('reads the template kind beside the body in both source queries', () => {
    // The server leaves a classification body empty unless the kind is selected with it, and a
    // template without a body is dropped from the picker.
    for (const document of [NativeLibraryClassificationTemplatesDocument, NativeSpaceClassificationTemplatesDocument]) {
      const selected: string[] = [];
      visit(document, {
        FragmentDefinition(fragment) {
          if (fragment.name.value !== 'ClassificationPickerTemplate') return;
          for (const selection of fragment.selectionSet.selections) {
            if (selection.kind === Kind.FIELD) selected.push(selection.name.value);
          }
        },
      });

      expect(selected).toEqual(expect.arrayContaining(['kind', 'body']));
    }
  });

  it('closePicker() flips open back to false', async () => {
    const wrapper = makeWrapper([platformMock([]), spaceScopedMock('root-space-1', [])]);
    const { result } = renderHook(() => useClassificationPicker('root-space-1'), { wrapper });

    act(() => result.current.openPicker());
    expect(result.current.open).toBe(true);
    await waitFor(() => expect(result.current.sources.every(s => !s.loading)).toBe(true));

    act(() => result.current.closePicker());
    expect(result.current.open).toBe(false);
  });
});
