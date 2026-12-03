/** @vitest-environment jsdom */
import type { MockedResponse } from '@apollo/client/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ResponseDefaultWhiteboardPreviewDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { useTemplatePicker } from '../useTemplatePicker';
import { nativeTemplate, nativeTemplateWrapper, templateLibraryMock, templatesMock } from './nativeTemplateMocks';

const report = vi.hoisted(() => vi.fn());
vi.mock('../settingsTemplates/useReportTemplateFailure', () => ({ useReportTemplateFailure: () => report }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const board = (id: string, url?: string, delay?: number): MockedResponse => ({
  request: { query: ResponseDefaultWhiteboardPreviewDocument, variables: { id } },
  delay,
  result: {
    data: {
      subtree: {
        __typename: 'NodeConnection',
        edges: [
          {
            __typename: 'NodeEdge',
            node: { __typename: 'Document', id: `${id}-board`, docType: 'EXCALIDRAW', preview: url ? { url } : null },
          },
        ],
      },
    },
  },
});

beforeEach(() => report.mockClear());

describe('native template picker', () => {
  it('starts closed, then loads and filters the space, account and platform sources', async () => {
    const { result } = renderHook(
      () => useTemplatePicker({ allowedTypes: ['callout'], rootSpaceId: 'live-space', accountId: 'account' }),
      {
        wrapper: nativeTemplateWrapper([
          templatesMock('live-space', [
            nativeTemplate('space-post', 'POST', 'Space post'),
            nativeTemplate('space-blueprint', 'SPACE', 'Other type'),
          ]),
          templateLibraryMock(['POST'], [nativeTemplate('account-post', 'POST', 'Account post')], 'account'),
          templateLibraryMock(['POST'], [nativeTemplate('platform-post', 'POST', 'Platform post')]),
        ]),
      }
    );
    expect(result.current.pickerProps.open).toBe(false);
    expect(result.current.selectedTemplateId).toBeNull();
    act(() => result.current.openPicker());
    expect(result.current.pickerProps.open).toBe(true);
    await waitFor(() => {
      expect(result.current.pickerProps.sources.map(source => source.templates.map(template => template.id))).toEqual([
        ['space-post'],
        ['account-post'],
        ['platform-post'],
      ]);
    });
    expect(result.current.pickerProps.sources[1].templates[0].ownerLabel).toBe('Local pack');
  });

  it('follows the catalogue cursor outside a space', async () => {
    const { result } = renderHook(() => useTemplatePicker({ allowedTypes: ['whiteboard'], open: true }), {
      wrapper: nativeTemplateWrapper([
        templateLibraryMock(
          ['DOCUMENT'],
          [nativeTemplate('first', 'DOCUMENT', 'First')],
          undefined,
          undefined,
          'opaque'
        ),
        templateLibraryMock(['DOCUMENT'], [nativeTemplate('next', 'DOCUMENT', 'Next')], undefined, 'opaque'),
      ]),
    });
    await waitFor(() =>
      expect(result.current.pickerProps.sources[0].templates.map(t => t.id)).toEqual(['first', 'next'])
    );
    expect(result.current.pickerProps.sources.map(source => source.key)).toEqual(['platform']);
  });

  it('previews the document and falls back to the card image when preview is pending', async () => {
    const { result } = renderHook(() => useTemplatePicker({ allowedTypes: ['whiteboard'], open: true }), {
      wrapper: nativeTemplateWrapper([
        templateLibraryMock(['DOCUMENT'], [nativeTemplate('template', 'DOCUMENT', 'Board', 'card-id')]),
        board('template'),
      ]),
    });
    await waitFor(() => expect(result.current.pickerProps.sources[0].templates).toHaveLength(1));
    act(() => result.current.pickerProps.onPreview('template'));
    await waitFor(() =>
      expect(result.current.pickerProps.previewContent).toEqual({
        type: 'whiteboard',
        sourceWhiteboardId: 'template-board',
        previewImageUrl: '/api/files/card-id',
      })
    );
  });

  it('keeps selection paired with the latest document and clears it on demand', async () => {
    const { result } = renderHook(() => useTemplatePicker({ allowedTypes: ['whiteboard'], open: true }), {
      wrapper: nativeTemplateWrapper([
        templateLibraryMock(['DOCUMENT'], [nativeTemplate('a', 'DOCUMENT', 'A'), nativeTemplate('b', 'DOCUMENT', 'B')]),
        board('a', '/a.png', 25),
        board('b', '/b.png'),
      ]),
    });
    await waitFor(() => expect(result.current.pickerProps.sources[0].templates).toHaveLength(2));
    act(() => result.current.pickerProps.onSelect('a'));
    act(() => result.current.pickerProps.onSelect('b'));
    await waitFor(() =>
      expect(result.current.selectedTemplateContent).toMatchObject({ sourceWhiteboardId: 'b-board' })
    );
    expect(result.current.selectedTemplateId).toBe('b');
    act(() => result.current.clearSelection());
    expect(result.current.selectedTemplateId).toBeNull();
    expect(result.current.selectedTemplateContent).toBeNull();
  });

  it('reports a failed native content read and clears the transient selection', async () => {
    const failure = new Error('test refusal');
    const { result } = renderHook(() => useTemplatePicker({ allowedTypes: ['whiteboard'], open: true }), {
      wrapper: nativeTemplateWrapper([
        templateLibraryMock(['DOCUMENT'], [nativeTemplate('a', 'DOCUMENT', 'A')]),
        { request: { query: ResponseDefaultWhiteboardPreviewDocument, variables: { id: 'a' } }, error: failure },
      ]),
    });
    await waitFor(() => expect(result.current.pickerProps.sources[0].templates).toHaveLength(1));
    act(() => result.current.pickerProps.onSelect('a'));
    await waitFor(() => expect(report).toHaveBeenCalledTimes(1));
    expect(result.current.selectedTemplateId).toBeNull();
  });
});
