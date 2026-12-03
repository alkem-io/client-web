import type { V2VcWizardSpacesQuery } from '@/core/apollo/generated-v2/graphql-schema';
import type { VcWizardSelectableSpace } from '@/crd/components/virtualContributor/creationWizard/VCCreationWizardView.types';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';

type WizardSpace = V2VcWizardSpacesQuery['spaces']['edges'][number]['node'];

export function mapNativeWizardSpaces(spaces: WizardSpace[]): VcWizardSelectableSpace[] {
  const readable = spaces.filter(space => space.can.read);
  const children = new Map<string, WizardSpace[]>();
  for (const space of readable) {
    if (!space.parent) continue;
    const siblings = children.get(space.parent.id) ?? [];
    siblings.push(space);
    children.set(space.parent.id, siblings);
  }
  const toItem = (space: WizardSpace): VcWizardSelectableSpace => ({
    id: space.id,
    displayName: space.about.displayName ?? '',
    avatarUrl: aboutImage(space.about, 'avatar')?.uri,
    color: pickColorFromId(space.id),
    level: space.depth === 0 ? 'space' : 'subspace',
    subspaces: children.get(space.id)?.map(toItem),
  });
  return readable.filter(space => space.depth === 0).map(toItem);
}
