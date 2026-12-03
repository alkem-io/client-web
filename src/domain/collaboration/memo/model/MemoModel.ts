import type { AuthorizationPrivilege, ContentUpdatePolicy } from '@/core/apollo/generated/graphql-schema';

/** A document's signed copies: its `valid` attestations, without the reader's own attempts beside them (spec 027 FR-030, FR-043). */
export const signedCopies = <T extends { status: string }>(attestations: readonly T[]): T[] =>
  attestations.filter(attestation => attestation.status === 'valid');

export interface MemoModel {
  id: string;
  /** The memo's valid signed copies (Document.attestations). */
  signedCopiesCount?: number;
  contentUpdatePolicy?: ContentUpdatePolicy;
  authorization?: {
    myPrivileges?: AuthorizationPrivilege[];
  };
  markdown?: string;
  /** The memo's preview file: the Markdown the collab service writes (S28-COLLAB1-MONOREPO). */
  previewUrl?: string;
  createdBy?: {
    id: string;
    profile?: {
      displayName: string;
      url: string;
      avatar?: { id: string; uri: string };
    };
  };
}
