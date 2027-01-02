import { useTranslation } from 'react-i18next';
import { ActorSwitches } from '@/crd/forms/callout/ActorSwitches';
import { LinksPrePopulateRows } from '@/crd/forms/callout/LinksPrePopulateRows';
import type { AllowedActors, LinkRow, ResponseType } from '@/crd/forms/callout/types';
import { Button } from '@/crd/primitives/button';
import { Label } from '@/crd/primitives/label';
import { Switch } from '@/crd/primitives/switch';

export type ResponsePanelProps = {
  types: readonly Exclude<ResponseType, 'none'>[];
  allowedActors: AllowedActors;
  onAllowedActorsChange: (next: AllowedActors) => void;
  /** Posts-only contribution-level comments switch (FR-32). */
  contributionCommentsEnabled: boolean;
  onContributionCommentsEnabledChange: (value: boolean) => void;
  /**
   * Whether the Posts contribution-comments switch is shown. Defaults to `true`.
   * A consumer sets `false` to hide it (and keep comments off) — e.g. a Virtual
   * Contributor's knowledge base, which does not support comments.
   */
  showContributionComments?: boolean;
  /** Pre-populate link rows (create-mode only). Pass `undefined` to hide. */
  prePopulateLinkRows?: LinkRow[];
  onPrePopulateLinkRowsChange?: (rows: LinkRow[]) => void;
  prePopulateLinkErrors?: Record<string, string | undefined>;
  /**
   * Optional file-attach for pre-populate link rows — wires the per-row
   * paperclip (the "& Files" half of "Links & Files"). Same upload callback
   * the References editor uses. Returns the resolved URL, or `null` on failure.
   */
  prePopulateLinkFileUpload?: (file: File) => Promise<string | null>;
  /** `accept` attribute for the pre-populate link file picker. */
  prePopulateLinkUploadAccept?: string;
  /**
   * Click handler for "Set Default Response" button (opens the nested dialog
   * via the connector). Rendered for post / memo / whiteboard types.
   */
  onSetDefaults?: () => void;
  disabled?: boolean;
};

export function ResponsePanel({
  types,
  allowedActors,
  onAllowedActorsChange,
  contributionCommentsEnabled,
  onContributionCommentsEnabledChange,
  showContributionComments = true,
  prePopulateLinkRows,
  onPrePopulateLinkRowsChange,
  prePopulateLinkErrors,
  prePopulateLinkFileUpload,
  prePopulateLinkUploadAccept,
  onSetDefaults,
  disabled,
}: ResponsePanelProps) {
  if (types.length === 0) return null;
  return (
    <div className="border border-border rounded-lg p-4 bg-muted/20 space-y-4">
      <ActorSwitches value={allowedActors} onChange={onAllowedActorsChange} disabled={disabled} />
      {types.includes('post') && showContributionComments && (
        <PostsCommentsField
          value={contributionCommentsEnabled}
          onChange={onContributionCommentsEnabledChange}
          disabled={disabled}
        />
      )}
      {types.includes('link') && prePopulateLinkRows && onPrePopulateLinkRowsChange && (
        <LinksPrePopulateRows
          rows={prePopulateLinkRows}
          onChange={onPrePopulateLinkRowsChange}
          errors={prePopulateLinkErrors}
          disabled={disabled}
          onFileUpload={prePopulateLinkFileUpload}
          uploadAccept={prePopulateLinkUploadAccept}
        />
      )}
      {onSetDefaults && <SetDefaultsButton onClick={onSetDefaults} disabled={disabled} />}
    </div>
  );
}

function PostsCommentsField({
  value,
  onChange,
  disabled,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation('crd-space');
  return (
    <div className="flex items-center justify-between">
      <Label htmlFor="contribution-comments-enabled" className="text-body text-foreground">
        {t('contributionSettings.commentsEnabled')}
      </Label>
      <Switch
        id="contribution-comments-enabled"
        checked={value}
        onCheckedChange={onChange}
        disabled={disabled}
        aria-label={t('contributionSettings.commentsEnabled')}
      />
    </div>
  );
}

function SetDefaultsButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  const { t } = useTranslation('crd-space');
  return (
    <div>
      <Button type="button" variant="outline" size="sm" onClick={onClick} disabled={disabled}>
        {t('contributionSettings.setDefaults')}
      </Button>
    </div>
  );
}
