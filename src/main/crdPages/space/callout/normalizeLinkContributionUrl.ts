import { ensureHttps, isValidHttpUrl } from '@/crd/lib/ensureHttps';

export function normalizeLinkContributionUrl(url: string): string | undefined {
  const trimmed = url.trim();
  if (/^\/api\/files\/[^\s]+$/i.test(trimmed)) return trimmed;
  if (!trimmed || /[\s\\]/.test(trimmed) || trimmed.startsWith('/')) return;
  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(trimmed);
  const hasHostAndPort = /^(?:[a-z\d-]+\.)*[a-z\d-]+:\d+(?:[/?#]|$)/i.test(trimmed);
  // An opaque URI like tel:12345 also looks like a hostname and port.
  const hasKnownScheme =
    /^(?:about|blob|data|file|ftp|ftps|geo|https?|javascript|magnet|mailto|news|nntp|sftp|sip|sips|sms|smsto|ssh|tel|urn|ws|wss):/i.test(
      trimmed
    );
  const bare = !hasScheme || (hasHostAndPort && !hasKnownScheme);
  if (bare && /^[^/?#]*@/.test(trimmed)) return;
  const normalized = bare ? ensureHttps(trimmed) : trimmed;
  if (/^https?:\/\//i.test(normalized) && isValidHttpUrl(normalized)) return normalized;
}
