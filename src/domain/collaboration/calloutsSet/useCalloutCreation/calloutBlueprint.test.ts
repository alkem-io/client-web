import { describe, expect, it } from 'vitest';
import {
  CalloutAllowedActors,
  CalloutContributionType,
  CalloutFramingType,
  PollResultsDetail,
  PollResultsVisibility,
} from '@/core/apollo/generated/graphql-schema';
import {
  contributorCollectionToServer,
  DEFAULT_CONTRIBUTOR_COLLECTION,
} from '@/main/crdPages/space/callout/contributorCollectionMapper';
import { calloutBlueprint } from './calloutBlueprint';

const profile = { displayName: 'Title', description: 'Body' };

describe('calloutBlueprint', () => {
  it('maps a text callout with whiteboard responses onto the root post', () => {
    const { blueprint, unsupported } = calloutBlueprint({
      framing: { type: CalloutFramingType.None, profile },
      settings: {
        framing: { commentsEnabled: false },
        contribution: {
          allowedTypes: [CalloutContributionType.Whiteboard],
          canAddContributions: CalloutAllowedActors.Admins,
          commentsEnabled: true,
        },
      },
      contributionDefaults: { defaultDisplayName: 'Response' },
    });
    expect(unsupported).toEqual([]);
    expect(blueprint.nodes).toEqual([
      {
        key: 'post',
        parent: null,
        type: 'post',
        attributes: [],
        profile: { display_name: 'Title', description: 'Body' },
        data: {
          content_kind: 'text',
          settings: {},
          response_kind: 'document',
          response_policy: {
            allowed_document_types: ['excalidraw'],
            accept_new: true,
            who: 'admins',
            comments_on_responses: true,
          },
          response_defaults: { display_name: 'Response', description: undefined },
          comments_enabled: false,
        },
      },
    ]);
    expect(blueprint.bindings).toEqual({ assets: {}, documents: {} });
  });

  it.each([
    { stored: 'no fixed map view', mapView: null },
    { stored: 'a fixed map view', mapView: { longitude: 4.9, latitude: 52.4, zoom: 6 } },
  ])('sends the contributors map setting only when there is a view: $stored', ({ mapView }) => {
    const { blueprint } = calloutBlueprint({
      framing: { type: CalloutFramingType.Contributors, profile },
      settings: {
        framing: { contributors: contributorCollectionToServer({ ...DEFAULT_CONTRIBUTOR_COLLECTION, mapView }) },
      },
    });
    // The server refuses null for an object attribute, so an automatic view is the setting's absence.
    const { settings } = blueprint.nodes[0].data as { settings: Record<string, unknown> };
    expect('map' in settings).toBe(mapView !== null);
    expect(settings.map).toEqual(mapView ?? undefined);
  });

  it('maps a poll onto its core.poll_option choice set', () => {
    const { blueprint } = calloutBlueprint({
      framing: {
        type: CalloutFramingType.Poll,
        profile,
        poll: {
          title: 'Q?',
          options: ['A', 'B'],
          settings: {
            allowContributorsAddOptions: true,
            minResponses: 1,
            maxResponses: 0,
            resultsVisibility: PollResultsVisibility.TotalOnly,
            resultsDetail: PollResultsDetail.Count,
          },
        },
      },
    });
    expect(blueprint.choiceSets[0]).toMatchObject({
      type: 'core.poll_option',
      settings: {
        question: 'Q?',
        min: 1,
        max: 0,
        allow_add: true,
        results_visibility: 'total-only',
        results_detail: 'count',
      },
      values: [
        { key: 'o0', value: 'A', sort_order: 0 },
        { key: 'o1', value: 'B', sort_order: 1 },
      ],
    });
  });

  it('creates a blank memo when the form supplies no initial Markdown', () => {
    const { blueprint, unsupported } = calloutBlueprint({
      framing: { type: CalloutFramingType.Memo, profile, memo: { profile: { displayName: 'M' } } },
    });
    expect(blueprint.nodes[1]).toMatchObject({ parent: 'post', type: 'document', data: { doc_type: 'richtext' } });
    expect(unsupported).toEqual([]);
  });

  it('gives a call to action its one link of the cta role', () => {
    const { blueprint, unsupported } = calloutBlueprint({
      framing: {
        type: CalloutFramingType.Link,
        profile,
        link: { uri: 'https://example.test/join', profile: { displayName: 'Join' } },
      },
    });
    expect(unsupported).toEqual([]);
    expect(blueprint.nodes[0]).toMatchObject({ data: { content_kind: 'cta' } });
    expect(blueprint.links).toEqual([{ owner: 'post', role: 'cta', uri: 'https://example.test/join', title: 'Join' }]);
  });

  it('adopts an imported office document as the content, and lets office responses take every office type and PDF', () => {
    const { blueprint } = calloutBlueprint(
      {
        framing: { type: CalloutFramingType.CollaboraDocument, profile, collaboraDocument: {} },
        settings: { contribution: { allowedTypes: [CalloutContributionType.CollaboraDocument] } },
      },
      { content: 'draft-1' }
    );
    expect(blueprint.nodes[1]).toEqual({
      key: 'content',
      parent: 'post',
      type: 'document',
      adopt: 'draft-1',
      role: 'CONTENT',
    });
    expect(blueprint.nodes[0]).toMatchObject({
      data: {
        response_kind: 'document',
        response_policy: {
          allowed_document_types: ['office_text', 'office_sheet', 'office_slides', 'office_drawing', 'pdf'],
        },
      },
    });
  });

  it.each([
    ['whiteboard', CalloutFramingType.Whiteboard, 'excalidraw', 'yjs'],
    ['memo', CalloutFramingType.Memo, 'richtext', 'yjs'],
    ['office', CalloutFramingType.CollaboraDocument, 'office_text', 'wopi'],
  ])('a task board keeps its %s framing as the board content', (_, type, docType, engine) => {
    const callout = { framing: { type, profile }, taskBoard: { columns: ['To do', 'Done'] } };
    const { blueprint } = calloutBlueprint(callout);
    expect(blueprint.nodes[0].data).toMatchObject({ content_kind: 'task_board' });
    expect(blueprint.nodes[0].data).not.toHaveProperty('response_kind');
    expect(blueprint.nodes[1]).toEqual({
      key: 'content',
      parent: 'post',
      type: 'document',
      profile: { display_name: 'Title' },
      attributes: [],
      data: { doc_type: docType, engine, role: 'content', has_content: false },
    });
    expect(blueprint.choiceSets).toContainEqual(
      expect.objectContaining({
        key: 'columns',
        type: 'core.stage',
        values: [expect.objectContaining({ value: 'To do' }), expect.objectContaining({ value: 'Done' })],
      })
    );
    expect(calloutBlueprint(callout, { content: 'draft-1' }).blueprint.nodes[1]).toEqual({
      key: 'content',
      parent: 'post',
      type: 'document',
      adopt: 'draft-1',
      role: 'CONTENT',
    });
  });
});
