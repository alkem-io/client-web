import { CommunityMembershipStatus, ContentUpdatePolicy } from '@/core/apollo/generated/graphql-schema';
import type {
  CollaboraConnectedUser,
  CollaboraReadonlyReason,
  CollaboraSaveStatus,
  CollaboraTerminalReason,
} from '@/crd/components/collabora/CollaboraCollabFooter';
import type { CollaboraConnectionStatus, DisconnectCause } from './useCollaboraPostMessage';

export type MapCollaboraFooterParams = {
  connectionStatus: CollaboraConnectionStatus;
  saveStatus: CollaboraSaveStatus;
  connectedUsers: CollaboraConnectedUser[];
  // The session check answered that nobody is signed in. Not the same as "not authenticated": while that
  // check is pending or unreachable the user may well be signed in, and must not be told to sign in.
  signedOut: boolean;
  hasEditPrivilege: boolean;
  isContribution: boolean;
  hasDeletePrivileges: boolean;
  onDelete?: () => void;
  contentUpdatePolicy?: ContentUpdatePolicy;
  // The Space/Subspace context types this as plain `string` in some callers; keep the wider type.
  myMembershipStatus?: CommunityMembershipStatus | string;
  /** Why the session dropped, from the connection monitor; drives cause-specific messaging. */
  disconnectCause?: DisconnectCause | null;
  /** Terminal condition (document gone / access revoked) when `connectionStatus` is `terminal`. */
  terminalReason?: CollaboraTerminalReason;
};

export type CollaboraFooterMappedProps = {
  saveStatus: CollaboraSaveStatus;
  memberCount: number;
  connectedUsers: CollaboraConnectedUser[];
  readonlyReason: CollaboraReadonlyReason;
  onDelete?: () => void;
  /** True once the session is in a hard disconnect (or terminal) state — drives the banner. */
  disconnected: boolean;
  /** True during the bounded self-heal window (soft transient drop) — shows a "reconnecting…" hint. */
  reconnecting: boolean;
  /** The disconnect cause when `disconnected` or `reconnecting`, else null. */
  disconnectCause: DisconnectCause | null;
  /**
   * True only when the disconnected session could have unsaved edits — i.e. an authenticated
   * editor whose save state was not confirmed "saved" at the drop. Gates the "recent changes
   * may not be saved" wording so read-only viewers / guests / cleanly-saved docs never see a
   * false data-loss warning (FR-012).
   */
  changesAtRisk: boolean;
  /** True when recovery is impossible (document gone / access revoked) — no retry (FR-013). */
  terminal: boolean;
  /** Which terminal condition, when `terminal`; else null. */
  terminalReason: CollaboraTerminalReason;
};

/**
 * Mirrors `mapMemoFooterProps` for Collabora documents. The readonly reason is derived
 * from the iframe's connection state first, then from a definite signed-out answer and client-side
 * privilege — Collabora doesn't give the embedder a synced/isReadOnly flag, so privilege
 * is the authoritative client signal for whether edits will be accepted.
 *
 * Delete is surfaced only for Collabora contributions (not framings): framing docs are
 * deleted by deleting the whole callout.
 */
export function mapCollaboraFooterProps(params: MapCollaboraFooterParams): CollaboraFooterMappedProps {
  const {
    connectionStatus,
    saveStatus,
    connectedUsers,
    signedOut,
    hasEditPrivilege,
    isContribution,
    hasDeletePrivileges,
    onDelete,
    contentUpdatePolicy,
    myMembershipStatus,
    disconnectCause,
    terminalReason,
  } = params;

  const canDelete = isContribution && hasDeletePrivileges && !!onDelete;

  const terminal = connectionStatus === 'terminal';
  const disconnected = connectionStatus === 'disconnected' || terminal;
  const reconnecting = connectionStatus === 'reconnecting';
  // Edit-capable session whose work wasn't confirmed saved at the drop → warn about loss. Not
  // for a terminal state (document gone / access revoked) — there's nothing to recover.
  const changesAtRisk = disconnected && !terminal && !signedOut && hasEditPrivilege && saveStatus !== 'saved';

  return {
    saveStatus,
    memberCount: connectedUsers.length,
    connectedUsers,
    readonlyReason: resolveReadonlyReason({
      connectionStatus,
      signedOut,
      hasEditPrivilege,
      contentUpdatePolicy,
      myMembershipStatus,
    }),
    onDelete: canDelete ? onDelete : undefined,
    disconnected,
    reconnecting,
    disconnectCause: disconnected || reconnecting ? (disconnectCause ?? 'unknown') : null,
    changesAtRisk,
    terminal,
    terminalReason: terminal ? (terminalReason ?? null) : null,
  };
}

type ResolveReadonlyReasonParams = {
  connectionStatus: CollaboraConnectionStatus;
  signedOut: boolean;
  hasEditPrivilege: boolean;
  contentUpdatePolicy?: ContentUpdatePolicy;
  myMembershipStatus?: CommunityMembershipStatus | string;
};

function resolveReadonlyReason({
  connectionStatus,
  signedOut,
  hasEditPrivilege,
  contentUpdatePolicy,
  myMembershipStatus,
}: ResolveReadonlyReasonParams): CollaboraReadonlyReason {
  // While actively (re)connecting, surface the connecting hint. Once disconnected/terminal the
  // dedicated disconnect banner owns the messaging, so no readonly reason is shown.
  if (connectionStatus === 'connecting' || connectionStatus === 'reconnecting') return 'connecting';
  if (connectionStatus === 'disconnected' || connectionStatus === 'terminal') return null;
  if (signedOut) return 'unauthenticated';
  if (hasEditPrivilege) return null;
  if (
    contentUpdatePolicy === ContentUpdatePolicy.Contributors &&
    myMembershipStatus !== CommunityMembershipStatus.Member
  ) {
    return 'noMembership';
  }
  return 'contentUpdatePolicy';
}
