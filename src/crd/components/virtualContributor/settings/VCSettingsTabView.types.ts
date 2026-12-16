/**
 * Public types for `VCSettingsTabView` + sub-section cards. Plain TypeScript
 * — no GraphQL types, no Apollo imports, no MUI imports.
 *
 * Implements the contract documented in
 * `specs/097-crd-user-settings/contracts/tab-vcSettings.ts`.
 *
 * Engine-conditional sub-section presence (Decision #17): the orchestrator
 * only renders cards whose props are PRESENT on `VcSettingsViewProps`. The
 * mapper omits absent cards entirely.
 */

import type { SectionSaveStatus } from '@/crd/components/common/FieldFooter';
import type { MarkdownUploadProps } from '@/crd/forms/markdown/MarkdownEditor';
import type { VcModelSelectProps } from '../VcModelSelect';
import type { VcPromptGraphCardProps } from './VCPromptGraphCard.types';

export type { SectionSaveStatus };

export type VcSearchVisibility = 'public' | 'account' | 'hidden';

export type VcAiEngine = 'alkemio' | 'expert' | 'openaiAssistant' | 'genericOpenai' | 'libraFlow' | 'guidance';

export type VcBodyOfKnowledgeType = 'alkemioSpace' | 'alkemioKnowledgeBase' | 'external';

export type VcVisibilityCardProps = {
  searchVisibility: VcSearchVisibility;
  onChangeSearchVisibility: (next: VcSearchVisibility) => void;
  searchVisibilitySaving: boolean;
  listedInStore: boolean;
  onToggleListedInStore: (next: boolean) => void;
  listedInStoreSaving: boolean;
};

export type VcBodyOfKnowledgeCardProps = {
  bodyOfKnowledgeType: VcBodyOfKnowledgeType;
  contentVisible?: boolean;
  onToggleContentVisible: (next: boolean) => void;
  contentVisibleSaving: boolean;
  lastUpdatedIso?: string;
  lastUpdatedUnavailable?: boolean;
  refreshInProgress?: boolean;
  checkingStatus?: boolean;
  onCheckStatus?: () => void;
  /** Pre-localized refresh-button label. */
  refreshLabel: string;
  canRefresh: boolean;
  refreshHelp?: string;
  onRefresh: () => void;
  refreshing: boolean;
};

/** Saved from the settings page's unsaved-changes bar, so the card has no Save of its own. */
export type VcPromptCardProps = {
  value: string;
  onChange: (next: string) => void;
  /** Pre-localized helper copy + variable list. */
  helpText: string;
  /** True while the save runs, so no edit can be made that the finished save would clear. */
  disabled?: boolean;
} & MarkdownUploadProps;

export type VcExternalConfigCardProps = {
  /** Always rendered empty; the parent never reads the current key from the server. */
  apiKey: string;
  onChangeApiKey: (next: string) => void;
  retiredAssistantId?: string;
  onMigrateAssistant?: () => void;
  /** Saved from the settings page's unsaved-changes bar, so the card has no Save of its own. */
  modelOptions: VcModelSelectProps['options'];
  modelChoice: VcModelSelectProps['choice'];
  onChangeModelChoice: VcModelSelectProps['onChangeChoice'];
  customModel: VcModelSelectProps['customModel'];
  onChangeCustomModel: VcModelSelectProps['onChangeCustomModel'];
  customModelError?: VcModelSelectProps['customModelError'];
  /** True while the save runs, so no edit can be made that the finished save would clear. */
  disabled?: boolean;
};

export type VcSettingsViewProps = {
  loading: boolean;
  visibility: VcVisibilityCardProps;
  /** Absent when `bodyOfKnowledgeType === 'external'`. */
  bodyOfKnowledge?: VcBodyOfKnowledgeCardProps;
  /** Absent when engine doesn't expose a prompt. */
  prompt?: VcPromptCardProps;
  /** Absent when engine has no external config. */
  externalConfig?: VcExternalConfigCardProps;
  /** Absent unless prompt-graph editing is enabled or the viewer is a platform admin. */
  promptGraph?: Omit<VcPromptGraphCardProps, 'labels'>;
};
