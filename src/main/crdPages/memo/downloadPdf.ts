export class PdfDownloadError extends Error {
  constructor(public readonly status: number) {
    super(`PDF download failed with status ${status}`);
    this.name = 'PdfDownloadError';
  }
}

export const parseContentDispositionFilename = (header: string | null): string | undefined => {
  if (!header) {
    return undefined;
  }
  // RFC 6266: the UTF-8 `filename*=` wins; the plain parameter is its ASCII stand-in, every other byte an underscore.
  const extended = /(?:^|;)\s*filename\*=UTF-8''([^;\s]+)/i.exec(header)?.[1];
  let utf8: string | undefined;
  try {
    utf8 = extended && decodeURIComponent(extended);
  } catch {
    utf8 = undefined;
  }
  const quoted = /(?:^|;)\s*filename="(.*?)"/i.exec(header);
  const bare = quoted ? undefined : /(?:^|;)\s*filename=([^;]+)/i.exec(header);
  const name = (utf8 || quoted?.[1] || bare?.[1])?.trim();
  return name || undefined;
};

type PdfDownload = {
  url: string;
  // When omitted, the name comes from the response's Content-Disposition header.
  filename?: string;
  // Aborting releases the server-side render slot and skips the save.
  signal?: AbortSignal;
};

export async function downloadPdf({ url, filename, signal }: PdfDownload): Promise<void> {
  const response = await fetch(url, { credentials: 'include', signal });
  if (!response.ok) {
    throw new PdfDownloadError(response.status);
  }

  const name =
    filename?.trim() || parseContentDispositionFilename(response.headers.get('content-disposition')) || 'memo';
  const objectUrl = URL.createObjectURL(await response.blob());
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = name.toLowerCase().endsWith('.pdf') ? name : `${name}.pdf`;
  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
  }
}
