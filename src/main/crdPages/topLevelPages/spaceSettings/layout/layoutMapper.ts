import type { SpaceLayoutSettingsQuery } from '@/core/apollo/generated-v2/graphql-schema';
import type { LayoutCallout, LayoutPoolColumn } from '@/crd/components/space/settings/SpaceSettingsLayoutView.types';
import type { pageSpace } from '@/domain/space/context/spacePageShellMapper';
import { orderedStages, stageSettings, type treePosts } from '@/domain/space/hooks/useSpacePage';
import { nativeSidebarLayout } from '@/main/crdPages/space/layout/sidebarWidgetPlan';

export type SpaceLevelTag = 'L0' | 'L1' | 'L2';
type Space = NonNullable<ReturnType<typeof pageSpace>>;
export type LayoutSettings = Extract<NonNullable<SpaceLayoutSettingsQuery['node']>, { stagePolicy?: unknown }>;
type Post = ReturnType<typeof treePosts>[number];

export function mapSpaceToLayoutColumns(
  space: Space,
  settings: LayoutSettings,
  posts: readonly Post[]
): LayoutPoolColumn[] {
  const postsByStage = new Map<string, LayoutCallout[]>();
  for (const post of posts) {
    if (!post.stage) continue;
    const stagePosts = postsByStage.get(post.stage.id) ?? [];
    stagePosts.push({ id: post.id, title: post.about.displayName ?? '', description: '', profileUrl: post.url ?? '' });
    postsByStage.set(post.stage.id, stagePosts);
  }
  const templates = new Map(settings.stages?.map(stage => [stage.id, stage.defaultTemplate]));
  const protectedFirst = settings.stagePolicy?.protectedFirst ?? 0;
  return orderedStages(space.stages).map((stage, index) => {
    const stageConfig = stageSettings(stage.settings);
    const sidebar = stageConfig.sidebar ?? [];
    const template = templates.get(stage.id);
    return {
      id: stage.id,
      title: stage.name,
      description: stage.description ?? '',
      isCurrentPhase: stage.id === space.currentStage?.id,
      isHidden: stageConfig.visible === false,
      isDeletable: index >= protectedFirst && stageConfig.protected !== true,
      layout: {
        descriptionCollapsed: stageConfig.description_display_mode === 'collapsed',
        showPublishDetails: stageConfig.show_publish_details !== false,
        ...nativeSidebarLayout(sidebar),
      },
      defaultCalloutTemplate: template ? { id: template.id, displayName: template.about.displayName ?? '' } : null,
      callouts: postsByStage.get(stage.id) ?? [],
    };
  });
}
