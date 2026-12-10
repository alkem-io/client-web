export type AccountResourceKind = 'space' | 'virtualContributor' | 'innovationPack' | 'innovationHub';

/** Callbacks resolved by the per-actor integration page. */
export type ContributorAccountCallbacks = {
  onCreateSpace: () => void;
  onCreateVc: () => void;
  onCreateInnovationPack: () => void;
  onCreateInnovationHub: () => void;
  /** Manage navigates to the resource's existing settings/admin URL. */
  onManage: (kind: AccountResourceKind, id: string, href: string) => void;
  /** Delete opens the confirmation dialog (page-level state). */
  onDelete: (kind: AccountResourceKind, id: string, name: string) => void;
};

/**
 * Pre-localized labels — both `user.account.*` and `org.account.*` resolve
 * the same shape from their own i18n namespaces. The mapper itself never
 * calls `t()`, keeping it actor-agnostic.
 */
export type ContributorAccountLabels = {
  spaces: { title: string };
  virtualContributors: { title: string };
  innovationPacks: { title: string };
  innovationHubs: { title: string };
  actions: { manage: string; delete: string };
};
