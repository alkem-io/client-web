import { makeVar } from '@apollo/client';

/**
 * Files whose content was replaced at the same address during this visit, by address. `File.url` reads carry the
 * version (v2TypePolicies), because a browser never loads an image again while its address is unchanged.
 */
export const fileVersions = makeVar<Record<string, string>>({});

export const markFileReplaced = (url: string) => fileVersions({ ...fileVersions(), [url]: Date.now().toString(36) });
