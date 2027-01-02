import type { AuthorizationPrivilege, CalloutFramingType } from '@/core/apollo/generated/graphql-schema';
import type { Identifiable } from '@/core/utils/Identifiable';
import type { ReferenceModel } from '@/domain/common/reference/ReferenceModel';
import type { TagsetModel } from '@/domain/common/tagset/TagsetModel';
import type { CommentsWithMessagesModel } from '@/domain/communication/room/models/CommentsWithMessagesModel';
import type { CalloutFormDetailsModel } from '../../callout-form/models/CalloutFormModels';
import type { LinkDetails } from '../../calloutContributions/link/models/LinkDetails';
import type { ClassificationTagsetWithAllowedValuesModel } from '../../calloutsSet/Classification/ClassificationTagset.model';
import type { MediaGalleryModel } from '../../mediaGallery/MediaGalleryModel';
import type { MemoModel } from '../../memo/model/MemoModel';
import type { PollDetailsModel } from '../../poll/models/PollModels';
import type { WhiteboardDetails } from '../../whiteboard/WhiteboardDialog/WhiteboardDialog.model';
import type { CalloutModelExtension, CalloutModelLight } from './CalloutModelLight';
import type { CalloutSettingsModelFull } from './CalloutSettingsModel';
import type { ContributionDefaultsModel } from './ContributionDefaultsModel';

export type CalloutReactionsSummaryModel = {
  total: number;
  emojis: string[];
  myReactionEmoji?: string | null;
  allowedEmojis: string[];
};

export type CalloutDetailsModel = CalloutModelLight & {
  framing: {
    profile: {
      id: string;
      displayName: string;
      description?: string;
      tagset?: TagsetModel;
      references?: ReferenceModel[];
      url: string;
      storageBucket: {
        id: string;
      };
    };
    type: CalloutFramingType;
    whiteboard?: WhiteboardDetails;
    memo?: MemoModel;
    link?: LinkDetails;
    mediaGallery?: MediaGalleryModel;
    poll?: PollDetailsModel;
    form?: CalloutFormDetailsModel;
    collaboraDocument?: {
      id: string;
      documentType: string;
      previewUrl?: string | null;
      authorization?: {
        id?: string;
        myPrivileges?: AuthorizationPrivilege[];
      };
      profile?: {
        id: string;
        displayName: string;
        url: string;
      };
    };
  };
  classification?: {
    flowState?: ClassificationTagsetWithAllowedValuesModel;
  };
  settings: CalloutSettingsModelFull;
  contributionDefaults: ContributionDefaultsModel;
  comments?: CommentsWithMessagesModel | undefined;
  contributions: CalloutContributionStub[];
  /** Tier-1 reactions summary. Optional — absent when the server reaction
   *  module is not yet deployed. */
  reactionsSummary?: CalloutReactionsSummaryModel | null;
  /** The server's verdict on reacting (Post.can.react), the same on every read of the post. */
  canReact?: boolean;
  boardCardType?: 'post' | 'task';
  ordinaryContributionCount?: number;
};

type TitledStub = {
  id: string;
  profile: {
    id: string;
    displayName: string;
    /** Markdown — preview material only (rendered clamped to one line). */
    description?: string;
  };
};

/**
 * Contribution stub carried by the `CalloutDetails` fragment: sort order plus
 * a title + description-preview stub of the contributed entity (exactly one is
 * set), so the delete confirmation can name contributions without an extra
 * query (feature 114).
 */
export type CalloutContributionStub = Identifiable & {
  sortOrder: number;
  post?: TitledStub;
  whiteboard?: TitledStub;
  memo?: TitledStub;
  link?: LinkDetails;
  collaboraDocument?: TitledStub;
};

/**
 * Extended CalloutDetailsModel with additional properties useful for the UI
 * Information queried and extended by the hook useCalloutsSet
 */
export type CalloutDetailsModelExtended = CalloutModelExtension<CalloutDetailsModel>;
