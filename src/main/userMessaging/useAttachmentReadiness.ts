import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { MessageAttachment } from '@/crd/components/comment/types';

const delays = [1000, 2000, 4000, 8000];
type Attempt = { controller: AbortController };

/**
 * Whether the resource is there now; `false` when it is still unavailable (404, 5xx or no network) and worth
 * asking again, `undefined` when it will not come. Outside the hook: React Compiler skips a hook with this
 * `try`, and its message array would then be new on every render.
 */
const probe = async (url: string, signal: AbortSignal): Promise<boolean | undefined> => {
  try {
    const response = await fetch(url, { method: 'HEAD', credentials: 'include', cache: 'no-store', signal });
    if (response.ok) return true;
    return response.status === 404 || (response.status >= 500 && response.status < 600) ? false : undefined;
  } catch {
    // Network failure is unavailable too; keep the same bounded budget.
    return false;
  }
};

/** A failed media load may precede placement. Probe that resource only after the error. */
export function useAttachmentReadiness<T extends { id: string; txnId?: string; attachments?: MessageAttachment[] }>(
  messages: T[],
  roomId: string | null | undefined
): (T & { attachments: MessageAttachment[] })[] {
  const attempts = useRef(new Map<string, Attempt>());
  const activeKeys = useRef(new Set<string>());
  const [retryKeys, setRetryKeys] = useState<Record<string, number>>({});
  const keyFor = (messageId: string, url: string | undefined) => JSON.stringify([roomId, messageId, url]);
  // A message being sent gets its `id` once the server answers; its transaction keeps a retry that began before.
  const identityOf = (message: T) => message.txnId ?? message.id;
  const keys = messages.flatMap(message =>
    (message.attachments ?? []).map(item => keyFor(identityOf(message), item.url))
  );
  const scope = JSON.stringify(keys);

  useLayoutEffect(() => {
    activeKeys.current = new Set(JSON.parse(scope) as string[]);
    for (const [key, attempt] of attempts.current) {
      if (!activeKeys.current.has(key)) {
        attempt.controller.abort();
        attempts.current.delete(key);
      }
    }
    setRetryKeys(previous => {
      const retained = Object.entries(previous).filter(([key]) => activeKeys.current.has(key));
      return retained.length === Object.keys(previous).length ? previous : Object.fromEntries(retained);
    });
  }, [scope]);

  useEffect(
    () => () => {
      for (const attempt of attempts.current.values()) attempt.controller.abort();
      attempts.current.clear();
      activeKeys.current.clear();
    },
    []
  );

  const retry = async (key: string, url: string) => {
    // A successful probe gets one presentation retry; decoding errors must not loop.
    if (!activeKeys.current.has(key) || attempts.current.has(key)) return;
    const attempt: Attempt = { controller: new AbortController() };
    attempts.current.set(key, attempt);
    const { signal } = attempt.controller;
    for (const delay of delays) {
      await new Promise<void>(resolve => {
        const finish = () => {
          clearTimeout(timer);
          signal.removeEventListener('abort', finish);
          resolve();
        };
        const timer = setTimeout(finish, delay);
        signal.addEventListener('abort', finish, { once: true });
      });
      if (signal.aborted) return;
      const available = await probe(url, signal);
      if (signal.aborted || available === undefined) return;
      if (available) {
        setRetryKeys(previous => ({ ...previous, [key]: 1 }));
        return;
      }
    }
  };

  return messages.map(message => ({
    ...message,
    attachments: (message.attachments ?? []).map(attachment => {
      const url = attachment.url;
      const key = keyFor(identityOf(message), url);
      return {
        ...attachment,
        retryKey: retryKeys[key] ?? 0,
        onLoadError: url
          ? () => {
              void retry(key, url);
            }
          : undefined,
      };
    }),
  }));
}
