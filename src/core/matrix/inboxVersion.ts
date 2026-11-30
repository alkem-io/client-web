import { ClientEvent, type MatrixClient, type MatrixEvent } from 'matrix-js-sdk';

const inboxVersionType = 'io.alkemio.notification_inbox_version';
const lastInboxVersion = new WeakMap<MatrixClient, string>();

export function watchInboxVersion(client: MatrixClient, actorId: string, refresh: () => void): () => void {
  const receive = (event: MatrixEvent) => {
    if (event.getType() !== inboxVersionType) return;
    const { kind, scope, version } = event.getContent();
    if (kind !== 'notifications' || scope !== actorId || typeof version !== 'string' || !version) return;
    if (lastInboxVersion.get(client) === version) return;
    lastInboxVersion.set(client, version);
    refresh();
  };
  client.on(ClientEvent.AccountData, receive);
  const cached = client.store.getAccountData(inboxVersionType);
  if (cached) receive(cached);
  return () => client.off(ClientEvent.AccountData, receive);
}
