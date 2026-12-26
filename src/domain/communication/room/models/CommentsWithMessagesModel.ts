import type { ActorType, AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import type { TagsetModel } from '@/domain/common/tagset/TagsetModel';
import type { VisualModel } from '@/domain/common/visual/model/VisualModel';

type ContributorModel = {
  /** The kind of actor that sent the message (User / VirtualContributor / …). */
  type?: ActorType;
  id: string;
  /** ActorCan.message: the viewer may open a direct chat with this actor (CREATE_MESSAGE on it, A2.2 option B). */
  canMessage?: boolean;
  profile?: {
    id: string;
    displayName: string;
    url: string;
    description?: string;
    tagline?: string;
    avatar?: VisualModel;
    tagsets?: TagsetModel[];
    location?: {
      country?: string;
      city?: string;
    };
  };
};

export type CommentsWithMessagesModel = {
  id: string;
  messagesCount: number;
  attachmentBucketId?: string | null;
  authorization?: { myPrivileges?: AuthorizationPrivilege[] };
  messages: {
    id: string;
    message: string;
    timestamp: number;
    /** When the newest edit was sent; set only for an edited message. */
    editedAt?: number;
    threadID?: string;
    reactions: {
      id: string;
      emoji: string;
      timestamp: number;
      sender?: { id: string; profile?: { displayName: string } };
    }[];
    attachments?: {
      externalReference?: string | null;
      displayName: string;
      mimeType?: string;
      size?: number;
      width?: number;
      height?: number;
    }[];
    sender?: ContributorModel;
  }[];
  vcInteractions: { threadID: string; virtualContributorID: string }[];
};
