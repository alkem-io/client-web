/**
 * Plain TypeScript types shared by the MCP API key CRD components
 * (McpApiKeysCard, McpApiKeyCreateDialog, McpApiKeyRevealPanel).
 *
 * The native integration container maps the issued key metadata into these
 * string literal unions and dates.
 */

export type McpApiKeyOperationOption = 'read' | 'tools';

export type McpApiKeyStatusOption = 'active' | 'expired' | 'revoked';

export type McpApiKeyRowData = {
  id: string;
  name: string;
  description?: string;
  operations: McpApiKeyOperationOption[];
  createdDate: Date;
  expiresAt: Date | undefined;
  lastUsedAt: Date | undefined;
  lastUsedFromIp: string | undefined;
  /** Precomputed by the container: REVOKED takes precedence over EXPIRED (FR-032). */
  status: McpApiKeyStatusOption;
};

export type McpApiKeyRevealData = {
  /** The plaintext key. Held only in memory for the life of the reveal panel. */
  apiKey: string;
  key: McpApiKeyRowData;
};
