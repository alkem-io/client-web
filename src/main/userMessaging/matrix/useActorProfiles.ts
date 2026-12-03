import { useApolloClient } from '@apollo/client';
import { useEffect, useRef, useState } from 'react';
import { ActorType } from '@/core/apollo/generated/graphql-schema';
import { MessageAuthorFacesDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type {
  MessageAuthorFacesQuery,
  MessageAuthorFacesQueryVariables,
} from '@/core/apollo/generated-v2/graphql-schema';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import type { SenderProfile } from './toConversationMessage';

const ACTOR_BATCH_LIMIT = 500;
const ACTOR_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
// The directory's node type is the actor's kind; a node of any other type has a kind the client does not name.
const KIND_OF_NODE: Partial<Record<string, ActorType>> = {
  User: ActorType.User,
  Organization: ActorType.Organization,
  Agent: ActorType.VirtualContributor,
};

/** Resolve authors outside the current membership from the authorized actor directory. */
const useActorProfiles = (
  actorIds: readonly string[],
  withUrl = false,
  withMessage = false
): ReadonlyMap<string, SenderProfile> => {
  const client = useApolloClient();
  const [profiles, setProfiles] = useState<ReadonlyMap<string, SenderProfile>>(new Map());
  const attempted = useRef(new Set<string>());
  const requestedKey = [...new Set(actorIds.filter(id => ACTOR_ID.test(id)))].join(',');

  useEffect(() => {
    if (!requestedKey) return;
    const pendingIds = requestedKey.split(',').filter(id => !attempted.current.has(id));
    for (let offset = 0; offset < pendingIds.length; offset += ACTOR_BATCH_LIMIT) {
      const ids = pendingIds.slice(offset, offset + ACTOR_BATCH_LIMIT);
      for (const id of ids) attempted.current.add(id);
      client
        .query<MessageAuthorFacesQuery, MessageAuthorFacesQueryVariables>({
          query: MessageAuthorFacesDocument,
          variables: { ids, ...(withUrl ? { withUrl } : {}), ...(withMessage ? { withMessage } : {}) },
        })
        .then(({ data }) => {
          const faces = new Map<string, SenderProfile>();
          for (const { node } of data?.actors.edges ?? []) {
            const displayName = node.about?.displayName;
            if (!displayName) continue;
            const kind = node.__typename ? KIND_OF_NODE[node.__typename] : undefined;
            faces.set(node.id, {
              displayName,
              avatarUri: aboutImage(node.about, 'avatar')?.uri,
              ...(node.url ? { url: node.url } : {}),
              ...(kind ? { kind } : {}),
              ...(node.can ? { canMessage: node.can.message } : {}),
            });
          }
          if (faces.size) setProfiles(previous => new Map([...previous, ...faces]));
        })
        .catch(() => {
          // Unresolvable authors keep the thread's existing unnamed-sender fallback.
        });
    }
  }, [client, requestedKey, withUrl, withMessage]);

  return profiles;
};

export { useActorProfiles };
