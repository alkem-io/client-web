import { AlkemioLogo } from '@/crd/components/common/AlkemioLogo';
import { Button } from '@/crd/primitives/button';
import { Label } from '@/crd/primitives/label';
import { RadioGroup, RadioGroupItem } from '@/crd/primitives/radio-group';

export type PlatformLogoOption = {
  id: string;
  label: string;
  /** The artwork; absent for the standard mark. */
  src?: string;
};

type PlatformLogoPickerProps = {
  title: string;
  description: string;
  saveLabel: string;
  options: PlatformLogoOption[];
  value: string;
  onChange: (id: string) => void;
  onSave: () => void;
  saveDisabled: boolean;
};

/** The top-bar logo choice: one card per option with its preview, then Save. */
export function PlatformLogoPicker({
  title,
  description,
  saveLabel,
  options,
  value,
  onChange,
  onSave,
  saveDisabled,
}: PlatformLogoPickerProps) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-section-title">{title}</h2>
        <p className="text-body text-muted-foreground">{description}</p>
      </div>
      <RadioGroup
        value={value}
        onValueChange={onChange}
        aria-label={title}
        className="grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
      >
        {options.map(option => {
          const itemId = `platform-logo-${option.id}`;
          return (
            <div
              key={option.id}
              data-logo-option={option.id}
              className="flex items-center gap-3 rounded-lg border border-border p-3 has-[[data-state=checked]]:border-primary"
            >
              <RadioGroupItem id={itemId} value={option.id} />
              <Label htmlFor={itemId} className="flex-1 cursor-pointer gap-3">
                {option.src ? (
                  <img src={option.src} alt="" className="size-8 object-contain" />
                ) : (
                  <AlkemioLogo variant="shapes" className="size-8" aria-hidden={true} />
                )}
                <span>{option.label}</span>
              </Label>
            </div>
          );
        })}
      </RadioGroup>
      <div>
        <Button type="button" onClick={onSave} disabled={saveDisabled}>
          {saveLabel}
        </Button>
      </div>
    </section>
  );
}
