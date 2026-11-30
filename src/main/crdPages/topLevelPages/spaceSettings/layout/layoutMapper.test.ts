import { describe, expect, test } from 'vitest';
import { nativeSidebarValues } from '@/main/crdPages/space/layout/sidebarWidgetPlan';
import { mapSpaceToLayoutColumns } from './layoutMapper';

type LayoutSpace = Parameters<typeof mapSpaceToLayoutColumns>[0];
type LayoutSettings = Parameters<typeof mapSpaceToLayoutColumns>[1];
type LayoutPost = Parameters<typeof mapSpaceToLayoutColumns>[2][number];

const first = { id: 'first', name: 'First', description: 'Description', sortOrder: 0, settings: { visible: true } };
const second = { id: 'second', name: 'Second', sortOrder: 1, settings: { visible: false } };
const modelSpace = (currentStage: { id: string } | null = { id: 'second' }) =>
  ({ stages: [second, first], currentStage }) as LayoutSpace;
const settings = {
  stagePolicy: { min: 1, max: null, protectedFirst: 1 },
  stages: [{ id: 'second', defaultTemplate: { id: 'template', about: { displayName: 'Default' } } }],
} as LayoutSettings;

describe('native space layout', () => {
  test('groups posts by stage id and preserves the server order and canonical URL', () => {
    const posts = [
      { id: 'post-a', stage: { id: 'second' }, about: { displayName: 'Post A' }, url: '/space/post-a' },
      { id: 'post-b', stage: { id: 'second' }, about: { displayName: 'Post B' }, url: null },
      { id: 'unassigned', stage: null, about: { displayName: 'Unassigned' } },
    ] as LayoutPost[];
    const columns = mapSpaceToLayoutColumns(modelSpace(), settings, posts);
    expect(columns[0].callouts).toEqual([]);
    expect(columns[1].callouts).toEqual([
      { id: 'post-a', title: 'Post A', description: '', profileUrl: '/space/post-a' },
      { id: 'post-b', title: 'Post B', description: '', profileUrl: '' },
    ]);
  });

  test('respects the current stage, visibility, default template and protected count', () => {
    const columns = mapSpaceToLayoutColumns(modelSpace(), settings, []);
    expect(columns.map(column => column.id)).toEqual(['first', 'second']);
    expect(columns[0]).toMatchObject({ isCurrentPhase: false, isHidden: false, isDeletable: false });
    expect(columns[1]).toMatchObject({
      isCurrentPhase: true,
      isHidden: true,
      isDeletable: true,
      defaultCalloutTemplate: { id: 'template', displayName: 'Default' },
    });
    expect(mapSpaceToLayoutColumns(modelSpace(null), settings, []).some(column => column.isCurrentPhase)).toBe(false);
  });

  test('adopts presentation settings and round-trips registered and unfamiliar sidebar values', () => {
    const space = {
      ...modelSpace(),
      stages: [
        {
          ...first,
          settings: {
            protected: true,
            description_display_mode: 'collapsed',
            show_publish_details: false,
            sidebar: ['intent', 'unknown-widget', 'guidelines'],
          },
        },
      ],
    };
    const [column] = mapSpaceToLayoutColumns(space, { ...settings, stagePolicy: { min: 1, protectedFirst: 0 } }, []);
    expect(column.isDeletable).toBe(false);
    expect(column.layout).toMatchObject({
      descriptionCollapsed: true,
      showPublishDetails: false,
      sidebar: ['intent', 'guidelines'],
    });
    expect(nativeSidebarValues(column.layout!.sidebar, column.layout!.sidebarUnknown)).toEqual([
      'intent',
      'unknown-widget',
      'guidelines',
    ]);
  });
});
