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
          allowed_response_types: ['whiteboard'],
          response_policy: {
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
        allowed_response_types: ['collabora_document'],
      },
    });
  });
});

it.each([
  [CalloutFramingType.Whiteboard, 'excalidraw', 'yjs'],
  [CalloutFramingType.Memo, 'richtext', 'yjs'],
  [CalloutFramingType.CollaboraDocument, 'office_text', 'wopi'],
])('owns the %s framing document separately from board cards', (type, docType, engine) => {
  const values = { framing: { type, profile }, taskBoard: { columns: ['Ready', 'Done'] } };
  const blank = calloutBlueprint(values);
  const existing = calloutBlueprint(values, { content: 'draft-1' });

  expect(blank.post).toMatchObject({ content_kind: 'task_board', board_framing: 'document' });
  expect(blank.post).not.toHaveProperty('allowed_response_types');
  expect(blank.blueprint.nodes[1]).toMatchObject({
    parent: 'post',
    type: 'document',
    data: { role: 'content', doc_type: docType, engine },
  });
  expect(existing.blueprint.nodes[1]).toMatchObject({ parent: 'post', adopt: 'draft-1', role: 'CONTENT' });
});

const ordinaryChoices = [
  [CalloutContributionType.Post, 'post'],
  [CalloutContributionType.Link, 'link'],
  [CalloutContributionType.Whiteboard, 'whiteboard'],
  [CalloutContributionType.Memo, 'memo'],
  [CalloutContributionType.CollaboraDocument, 'collabora_document'],
] as const;

const framingChoices = [
  [CalloutFramingType.None, 'text'],
  [CalloutFramingType.Link, 'cta'],
  [CalloutFramingType.Whiteboard, 'document'],
  [CalloutFramingType.Memo, 'document'],
  [CalloutFramingType.CollaboraDocument, 'document'],
  [CalloutFramingType.MediaGallery, 'gallery'],
  [CalloutFramingType.Poll, 'poll'],
  [CalloutFramingType.Contributors, 'contributors'],
  [CalloutFramingType.Spaces, 'spaces'],
  [CalloutFramingType.Form, 'form'],
] as const;

it.each(Array.from({ length: 32 }, (_, subset) => [subset]))(
  'keeps the complete ordered ordinary admission list for mask %i with every framing',
  subset => {
    const choices = ordinaryChoices.filter((_, index) => subset & (1 << index));
    for (const leading of choices.length ? choices : [undefined]) {
      const ordered = leading ? [leading, ...choices.filter(choice => choice !== leading)] : [];
      for (const [type] of framingChoices) {
        const { post } = calloutBlueprint({
          framing: { type, profile },
          settings: { contribution: { allowedTypes: ordered.map(([kind]) => kind) } },
        });
        expect(post.allowed_response_types).toEqual(ordered.map(([, wire]) => wire));
      }
    }
  }
);

it.each(framingChoices)('keeps framing %s independent of the posted-card column set', (type, wire) => {
  const { blueprint, post } = calloutBlueprint({
    framing: {
      type,
      profile,
      link: { uri: 'https://example.test/a', profile: { displayName: 'Open' } },
      poll: {
        title: 'Choose',
        options: ['A', 'B'],
        settings: {
          allowContributorsAddOptions: false,
          minResponses: 1,
          maxResponses: 1,
          resultsVisibility: PollResultsVisibility.Visible,
          resultsDetail: PollResultsDetail.Count,
        },
      },
    },
    settings: { contribution: { allowedTypes: [CalloutContributionType.Post] } },
    taskBoard: { columns: ['Ready', 'Done'] },
  });
  expect(post).toMatchObject({
    content_kind: 'task_board',
    board_framing: wire,
    allowed_response_types: ['post'],
  });
  expect(blueprint.choiceSets).toContainEqual(
    expect.objectContaining({
      type: 'core.stage',
      values: [expect.objectContaining({ value: 'Ready' }), expect.objectContaining({ value: 'Done' })],
    })
  );
});

it('carries closed administration-only contributions independently of a form submission policy', () => {
  const { post } = calloutBlueprint({
    framing: { type: CalloutFramingType.Form, profile },
    settings: {
      contribution: {
        allowedTypes: [CalloutContributionType.Link, CalloutContributionType.Memo],
        canAddContributions: CalloutAllowedActors.Admins,
        enabled: false,
      },
    },
  });
  expect(post).toMatchObject({
    allowed_response_types: ['link', 'memo'],
    response_policy: {
      accept_new: true,
      ordinary: { accept_new: false, who: 'admins' },
    },
  });
});
