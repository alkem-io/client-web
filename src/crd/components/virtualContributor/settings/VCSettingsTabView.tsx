import { format } from 'date-fns';
import { Globe, Info, Key, MessageSquare, RefreshCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { type SectionSaveStatus, FieldFooter as SharedFieldFooter } from '@/crd/components/common/FieldFooter';
import { SettingsCard } from '@/crd/components/contributor/settings/SettingsCard';
import { VCPromptGraphCard } from '@/crd/components/virtualContributor/settings/VCPromptGraphCard';
import { MarkdownEditor } from '@/crd/forms/markdown/MarkdownEditor';
import { resolveDateFnsLocale } from '@/crd/lib/dateFnsLocale';
import { Button } from '@/crd/primitives/button';
import { Input } from '@/crd/primitives/input';
import { Label } from '@/crd/primitives/label';
import { RadioGroup, RadioGroupItem } from '@/crd/primitives/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/crd/primitives/select';
import { Separator } from '@/crd/primitives/separator';
import { Skeleton } from '@/crd/primitives/skeleton';
import { Switch } from '@/crd/primitives/switch';
import type {
  VcBodyOfKnowledgeCardProps,
  VcExternalConfigCardProps,
  VcPromptCardProps,
  VcSearchVisibility,
  VcSettingsViewProps,
  VcVisibilityCardProps,
} from './VCSettingsTabView.types';

type SectionLabels = {
  save: string;
  saving: string;
  saved: string;
  retry: string;
};

type FFProps = {
  hint?: string;
  dirty: boolean;
  status: SectionSaveStatus;
  onSave: () => void;
  labels: SectionLabels;
};

const FF = (p: FFProps) => (
  <SharedFieldFooter hint={p.hint} dirty={p.dirty} status={p.status} onSave={p.onSave} labels={p.labels} />
);

export function VCSettingsTabView(props: VcSettingsViewProps) {
  const { t } = useTranslation('crd-contributorSettings');

  if (props.loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const labels: SectionLabels = {
    save: t('shared.save'),
    saving: t('shared.saving'),
    saved: t('shared.saved'),
    retry: t('shared.save'),
  };

  return (
    <div className="space-y-6">
      <VCVisibilityCard {...props.visibility} />
      {props.bodyOfKnowledge ? <VCBodyOfKnowledgeCard {...props.bodyOfKnowledge} /> : null}
      {props.prompt ? <VCPromptCard {...props.prompt} labels={labels} /> : null}
      {props.externalConfig ? <VCExternalConfigCard {...props.externalConfig} labels={labels} /> : null}
      {props.promptGraph ? <VCPromptGraphCard {...props.promptGraph} labels={labels} /> : null}
    </div>
  );
}

// ────────────────── Sub-section cards ──────────────────

function VCVisibilityCard(p: VcVisibilityCardProps) {
  const { t } = useTranslation('crd-contributorSettings');
  const onValueChange = (value: string) => p.onChangeSearchVisibility(value as VcSearchVisibility);
  const listedDisabled = p.searchVisibility !== 'public' || p.listedInStoreSaving;
  return (
    <SettingsCard icon={Globe} title={t('vc.visibility.title')} description={t('vc.visibility.helper')}>
      <RadioGroup value={p.searchVisibility} onValueChange={onValueChange} aria-busy={p.searchVisibilitySaving}>
        <RadioOption
          value="public"
          label={t('vc.visibility.publicLabel')}
          description={t('vc.visibility.publicDescription')}
        />
        <RadioOption
          value="account"
          label={t('vc.visibility.accountLabel')}
          description={t('vc.visibility.accountDescription')}
        />
        <RadioOption
          value="hidden"
          label={t('vc.visibility.hiddenLabel')}
          description={t('vc.visibility.hiddenDescription')}
        />
      </RadioGroup>

      <Separator className="my-4 opacity-50" />

      <div className="flex items-start justify-between gap-4">
        <div>
          <Label className="text-card-title">{t('vc.visibility.listedInStoreLabel')}</Label>
          <p className="mt-1 text-caption text-muted-foreground">{t('vc.visibility.listedInStoreHelper')}</p>
        </div>
        <Switch
          checked={p.listedInStore}
          disabled={listedDisabled}
          aria-busy={p.listedInStoreSaving}
          onCheckedChange={p.onToggleListedInStore}
          aria-label={t('vc.visibility.listedInStoreLabel')}
        />
      </div>
    </SettingsCard>
  );
}

function RadioOption({ value, label, description }: { value: string; label: string; description: string }) {
  const id = `vc-visibility-${value}`;
  return (
    <div className="flex items-start gap-3">
      <RadioGroupItem value={value} id={id} className="mt-0.5" />
      <Label htmlFor={id} className="flex-1 cursor-pointer">
        <span className="text-card-title">{label}</span>
        <p className="mt-0.5 text-caption text-muted-foreground">{description}</p>
      </Label>
    </div>
  );
}

function VCBodyOfKnowledgeCard(p: VcBodyOfKnowledgeCardProps) {
  const { t, i18n } = useTranslation('crd-contributorSettings');
  const locale = resolveDateFnsLocale(i18n.language);
  const { t: tSpace } = useTranslation('crd-space');
  let lastUpdatedDisplay = t('vc.bodyOfKnowledge.never');
  if (p.lastUpdatedUnavailable) lastUpdatedDisplay = tSpace('tabs.unavailable');
  else if (p.lastUpdatedIso) lastUpdatedDisplay = format(new Date(p.lastUpdatedIso), 'PPpp', { locale });
  return (
    <SettingsCard icon={Info} title={t('vc.bodyOfKnowledge.title')} description={t('vc.bodyOfKnowledge.helper')}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <Label className="text-card-title">{t('vc.bodyOfKnowledge.privacyToggleLabel')}</Label>
          <p className="mt-1 text-caption text-muted-foreground">
            {p.contentVisible === undefined ? tSpace('tabs.unavailable') : t('vc.bodyOfKnowledge.privacyToggleHelper')}
          </p>
        </div>
        <Switch
          checked={p.contentVisible === false}
          disabled={p.contentVisible === undefined || p.contentVisibleSaving}
          aria-busy={p.contentVisibleSaving}
          onCheckedChange={hide => p.onToggleContentVisible(!hide)}
          aria-label={t('vc.bodyOfKnowledge.privacyToggleLabel')}
        />
      </div>

      <Separator className="my-4 opacity-50" />

      {p.refreshHelp && <p className="mb-3 text-body text-muted-foreground">{p.refreshHelp}</p>}

      {p.refreshInProgress && (
        <p role="status" className="mb-3 flex items-center text-body text-primary">
          <RefreshCcw aria-hidden="true" className="mr-2 size-4 animate-spin" />
          {t('vc.bodyOfKnowledge.refreshInProgress')}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-caption text-muted-foreground">
          {t('vc.bodyOfKnowledge.lastUpdated')} <span className="text-foreground">{lastUpdatedDisplay}</span>
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={p.onRefresh}
          disabled={!p.canRefresh || p.refreshing || p.refreshInProgress || p.checkingStatus}
          aria-busy={p.refreshing}
        >
          <RefreshCcw aria-hidden="true" className="mr-2 size-4" />
          {p.refreshing ? t('vc.bodyOfKnowledge.refreshSubmitting') : p.refreshLabel}
        </Button>
      </div>
      {p.onCheckStatus && (
        <Button
          type="button"
          variant="ghost"
          className="mt-2"
          onClick={p.onCheckStatus}
          disabled={p.checkingStatus || p.refreshing}
          aria-busy={p.checkingStatus}
        >
          {t('vc.bodyOfKnowledge.checkStatus')}
        </Button>
      )}
    </SettingsCard>
  );
}

function VCPromptCard(p: VcPromptCardProps & { labels: SectionLabels }) {
  const { t } = useTranslation('crd-contributorSettings');
  return (
    <SettingsCard icon={MessageSquare} title={t('vc.prompt.title')} description={p.helpText}>
      <MarkdownEditor
        value={p.value}
        onChange={p.onChange}
        onImageUpload={p.onImageUpload}
        iframeAllowedUrls={p.iframeAllowedUrls}
        onError={p.onError}
      />
      <FF dirty={p.dirty} status={p.status} onSave={p.onSave} labels={p.labels} />
    </SettingsCard>
  );
}

function VCExternalConfigCard(p: VcExternalConfigCardProps & { labels: SectionLabels }) {
  const { t } = useTranslation('crd-contributorSettings');
  return (
    <SettingsCard icon={Key} title={t('vc.externalConfig.title')} description={t('vc.externalConfig.helper')}>
      <div>
        <Label className="text-card-title" htmlFor="vc-api-key">
          {t('vc.externalConfig.apiKeyLabel')}
        </Label>
        <Input
          id="vc-api-key"
          type="password"
          value={p.apiKey}
          onChange={e => p.onChangeApiKey(e.target.value)}
          placeholder={t('vc.externalConfig.apiKeyPlaceholder')}
          className="mt-2"
          aria-label={t('vc.externalConfig.apiKeyLabel')}
        />
        <p className="mt-1 text-caption text-muted-foreground">{t('vc.externalConfig.apiKeyHelper')}</p>
      </div>

      {p.retiredAssistantId && (
        <div className="mt-4 space-y-2">
          <p className="text-body text-destructive">
            {t('vc.externalConfig.retiredAssistant', { id: p.retiredAssistantId })}
          </p>
          <Button type="button" variant="outline" onClick={p.onMigrateAssistant}>
            {t('vc.externalConfig.migrateAssistant')}
          </Button>
        </div>
      )}

      <div className="mt-4">
        <Label className="text-card-title" htmlFor="vc-model">
          {t('vc.externalConfig.modelLabel')}
        </Label>
        <Select value={p.modelValue} onValueChange={p.onChangeModel}>
          <SelectTrigger id="vc-model" className="mt-2 w-full" aria-label={t('vc.externalConfig.modelLabel')}>
            <SelectValue placeholder={t('vc.externalConfig.modelLabel')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="provider-default">{t('vc.externalConfig.providerDefault')}</SelectItem>
            {p.modelOptions.map(opt => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <FF dirty={p.dirty} status={p.status} onSave={p.onSave} labels={p.labels} />
    </SettingsCard>
  );
}
