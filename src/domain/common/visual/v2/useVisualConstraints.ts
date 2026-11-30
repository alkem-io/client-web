import { useCreateSpaceVisualConstraintsQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { VisualConstraints } from '@/domain/common/visual/model/VisualModel';
/** Crop and file constraints from the platform's declared visual roles. */
export const useVisualConstraints = ({ skip = false } = {}) => {
  const { data, loading } = useCreateSpaceVisualConstraintsQuery({ skip });
  const constraintsFor = (role: string): VisualConstraints | null => {
    const found = data?.config.visualConstraints.find(constraint => constraint.name === role);
    if (!found) return null;
    const { name: _name, __typename: _typename, ...constraints } = found;
    return constraints;
  };
  return { constraintsFor, loading };
};
