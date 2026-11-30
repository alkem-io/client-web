import type { FlowStateLayout } from '@/domain/collaboration/InnovationFlow/utils/resolveFlowStateLayout';
import { pageSpace } from '@/domain/space/context/spacePageShellMapper';
import { stageSettings, useSpacePageData } from '@/domain/space/hooks/useSpacePage';

/** The post's stage determines its card layout from the cached Space document (021 F083). */
export function useFlowStateLayout(spaceId: string | undefined, stageId: string | undefined): FlowStateLayout {
  const data = useSpacePageData(stageId ? spaceId : undefined, 'space');
  const space = spaceId ? pageSpace(data?.node, spaceId) : undefined;
  const settings = stageSettings(space?.stages?.find(stage => stage.id === stageId)?.settings);
  return {
    descriptionCollapsed: settings.description_display_mode === 'collapsed',
    showPublishDetails: settings.show_publish_details !== false,
  };
}
