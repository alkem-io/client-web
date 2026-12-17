import { useTranslation } from 'react-i18next';
import { Input } from '@/crd/primitives/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/crd/primitives/select';

export const PROVIDER_DEFAULT_MODEL_CHOICE = 'provider-default';
export const OTHER_MODEL_CHOICE = 'other';

export type VcModelSelectProps = {
  id: string;
  /** Model ids, shown exactly as written. */
  options: string[];
  /** `provider-default`, one of `options`, or `other`. */
  choice: string;
  onChangeChoice: (next: string) => void;
  /** The typed model id, shown when `choice` is `other`. */
  customModel: string;
  onChangeCustomModel: (next: string) => void;
  /** Pre-localized reason the typed id is refused. */
  customModelError?: string;
  disabled?: boolean;
};

/** The provider default, the offered OpenAI models, and "Other…" with a field for any model id. */
export function VcModelSelect(p: VcModelSelectProps) {
  const { t } = useTranslation('crd-contributorSettings');
  const customId = `${p.id}-custom`;
  const errorId = `${p.id}-custom-error`;
  return (
    <div className="flex flex-col gap-2">
      <Select value={p.choice} onValueChange={p.onChangeChoice} disabled={p.disabled}>
        <SelectTrigger id={p.id} className="w-full" aria-label={t('vc.externalConfig.modelLabel')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={PROVIDER_DEFAULT_MODEL_CHOICE}>{t('vc.externalConfig.providerDefault')}</SelectItem>
          {p.options.map(option => (
            <SelectItem key={option} value={option}>
              {/* `.text-control .font-normal` keeps the select from upper-casing a model id. */}
              <span className="font-normal">{option}</span>
            </SelectItem>
          ))}
          <SelectItem value={OTHER_MODEL_CHOICE}>{t('vc.externalConfig.otherModel')}</SelectItem>
        </SelectContent>
      </Select>
      {p.choice === OTHER_MODEL_CHOICE && (
        <div className="flex flex-col gap-1">
          <Input
            id={customId}
            value={p.customModel}
            onChange={event => p.onChangeCustomModel(event.target.value)}
            disabled={p.disabled}
            aria-label={t('vc.externalConfig.customModelLabel')}
            placeholder={t('vc.externalConfig.customModelLabel')}
            aria-invalid={p.customModelError ? true : undefined}
            aria-describedby={p.customModelError ? errorId : undefined}
          />
          {p.customModelError && (
            <p id={errorId} className="text-caption text-destructive">
              {p.customModelError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
