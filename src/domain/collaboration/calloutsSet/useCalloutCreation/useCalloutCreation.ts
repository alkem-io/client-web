import { useApolloClient } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  CalloutAllowedActors,
  CalloutVisibility,
  CreateCalloutContributionInput,
  CreateCalloutContributorsSettingsInput,
  CreateCalloutFormInput,
  CreateCalloutSelectionSettingsInput,
  CreateCalloutSpacesSettingsInput,
  CreateCalloutTaskBoardInput,
  CreateReferenceInput,
  CreateTagsetInput,
  VisualType,
} from '@/core/apollo/generated/graphql-schema';
import {
  CalloutContributionType,
  CalloutFramingType,
  CollaboraDocumentType,
  TagsetReservedName,
  CalloutVisibility as Visibility,
} from '@/core/apollo/generated/graphql-schema';
import {
  useCalloutCreatePostMutation,
  useSettingsUpdateTemplatePostMutation,
  useSpaceSettingsUpsertLinkMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { DocType } from '@/core/apollo/generated-v2/graphql-schema';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { useNotification } from '@/core/ui/notifications/useNotification';
import type { MemoFieldSubmittedValues } from '@/domain/collaboration/memo/model/MemoFieldSubmittedValues';
import { useSpacePageData } from '@/domain/space/hooks/useSpacePage';
import {
  useCalloutDocumentDraft,
  useOfficeDocumentImport,
} from '@/main/crdPages/space/callout/useOfficeDocumentImport';
import type { LinkFramingFieldSubmittedValues } from '../../callout/CalloutFramings/LinkFramingFieldSubmittedValues';
import type { ContributionDefaultsModel } from '../../callout/models/ContributionDefaultsModel';
import { linkResponseBlueprint } from '../../calloutContributions/documentResponseBlueprint';
import type { PollFormFieldSubmittedValues } from '../../poll/models/PollModels';
import type { WhiteboardFieldSubmittedValues } from '../../whiteboard/WhiteboardPreview/WhiteboardField';
import { useCalloutsSetAuthorization } from '../authorization/useCalloutsSetAuthorization';
import { calloutBlueprint, OFFICE_DOC_TYPE } from './calloutBlueprint';

export interface CalloutCreationType {
  classification?: {
    tagsets: CreateTagsetInput[];
  };
  framing: {
    type: CalloutFramingType;
    profile: {
      displayName: string;
      description?: string;
      referencesData?: CreateReferenceInput[];
      tagsets?: CreateTagsetInput[];
    };
    whiteboard?: WhiteboardFieldSubmittedValues;
    /**
     * Collabora-document framing input, with one field per creation path. On blank-create,
     * `displayName` + `documentType` are sent. On the upload path all are omitted (server derives
     * `documentType` from the uploaded file's MIME and defaults `displayName` from the filename).
     * On the copy path only `sourceCollaboraDocumentID` is sent — the rest is inherited from the
     * source document server-side.
     */
    collaboraDocument?: {
      displayName?: string;
      documentType?: CollaboraDocumentType;
      sourceCollaboraDocumentID?: string;
    };
    tags?: string[];
    link?: LinkFramingFieldSubmittedValues;
    mediaGallery?: {
      nameID?: string;
      visuals: {
        aspectRatio: number;
        maxHeight: number;
        maxWidth: number;
        minHeight: number;
        minWidth: number;
        name: VisualType;
        uri: string;
        alternativeText?: string;
      }[];
    };
    poll?: PollFormFieldSubmittedValues;
    form?: CreateCalloutFormInput;
    memo?: MemoFieldSubmittedValues;
  };
  settings?: {
    framing?: {
      commentsEnabled?: boolean;
      /** Contributor-collection config — set only for CONTRIBUTORS framing (feature 008). */
      contributors?: CreateCalloutContributorsSettingsInput;
      /** Selection mode + curated ids — for CONTRIBUTORS or SPACES framing (feature 025). */
      selection?: CreateCalloutSelectionSettingsInput;
      /** Card-variant settings — SPACES framing only. */
      spaces?: CreateCalloutSpacesSettingsInput;
    };
    contribution?: {
      enabled?: boolean;
      allowedTypes?: CalloutContributionType[];
      allowedDocumentTypes?: string[];
      canAddContributions?: CalloutAllowedActors;
      commentsEnabled?: boolean;
    };
    visibility?: CalloutVisibility;
  };
  contributions?: CreateCalloutContributionInput[];
  contributionDefaults?: ContributionDefaultsModel;
  /** Creates the callout as a Tasks board, with these columns or the server's default ones. */
  taskBoard?: CreateCalloutTaskBoardInput & { cardType?: 'post' | 'task' };
  sendNotification?: boolean;
}

export interface CalloutCreationParams {
  calloutsSetId?: string;
  initialOpened?: boolean;
}

export type CalloutTemplateCopy = {
  id: string;
  profile: { display_name?: string; description?: string };
  data: Record<string, unknown>;
};

export interface CalloutCreationUtils {
  handleCreateCallout: (
    callout: CalloutCreationType,
    file?: File,
    template?: CalloutTemplateCopy
  ) => Promise<{ id: string } | undefined>;
  loading: boolean;
  canCreateCallout: boolean;
}

/**
 * Natively the callouts set is its space (021 F029): a callout is a post the native createPost creates there, in the
 * stage of the callout's flow-state classification. An uploaded office file or PDF is imported as a draft of the space
 * the post adopts (useOfficeDocumentImport). Tags and references follow on the created post (updatePost, upsertLink),
 * then its pre-populated link responses (legacy's create contributions), one createPost each.
 */
export const useCalloutCreation = ({ calloutsSetId }: CalloutCreationParams): CalloutCreationUtils => {
  const [isCreating, setIsCreating] = useState(false);
  const { t } = useTranslation();
  const notify = useNotification();
  const { canCreateCallout, loading } = useCalloutsSetAuthorization({ calloutsSetId });
  const node = useSpacePageData(calloutsSetId, 'space')?.node;
  const stages = (node && 'stages' in node && node.stages) || [];

  const client = useApolloClient();
  const [createPost] = useCalloutCreatePostMutation();
  const documentDraft = useCalloutDocumentDraft();
  const [updatePost] = useSettingsUpdateTemplatePostMutation();
  const [upsertLink] = useSpaceSettingsUpsertLinkMutation();
  const importDocument = useOfficeDocumentImport();

  const handleCreateCallout = async (callout: CalloutCreationType, file?: File, template?: CalloutTemplateCopy) => {
    if (!calloutsSetId) {
      return;
    }
    const flowState = callout.classification?.tagsets.find(tagset => tagset.name === TagsetReservedName.FlowState);
    const stage = stages.find(candidate => candidate.name === flowState?.tags?.[0])?.id;

    setIsCreating(true);
    try {
      if (template) {
        const { data } = await createPost({
          variables: {
            input: {
              parent: calloutsSetId,
              stage,
              template: template.id,
              blueprint: {
                root: 'post',
                nodes: [
                  {
                    key: 'post',
                    profile: template.profile,
                    ...(Object.keys(template.data).length > 0 && { data: template.data }),
                  },
                ],
              },
              publish: callout.settings?.visibility === Visibility.Published,
              notify: callout.sendNotification,
            },
          },
          refetchQueries: ['SpaceTree', 'SpaceStageFeed', 'PostDetail', 'SpacePostResponses'],
          awaitRefetchQueries: true,
        });
        return data?.createPost.node;
      }
      const createDraft = (
        source: { sourceDocument: string } | { initialMarkdown: string },
        docType: DocType,
        displayName: string
      ) => documentDraft({ parent: calloutsSetId, docType, displayName, ...source });
      const { framing, contributionDefaults: defaults } = callout;
      let content: string | undefined;
      let responseDefault: string | undefined;
      if (framing.type === CalloutFramingType.Whiteboard && !framing.whiteboard?.draftWhiteboardID) {
        const source = framing.whiteboard?.sourceWhiteboardID;
        if (source)
          content = await createDraft(
            { sourceDocument: source },
            DocType.Excalidraw,
            framing.whiteboard?.profile?.displayName ?? framing.profile.displayName
          );
      }
      if (framing.type === CalloutFramingType.Memo && framing.memo?.markdown) {
        content = await createDraft(
          { initialMarkdown: framing.memo.markdown },
          DocType.Richtext,
          framing.memo.profile.displayName ?? framing.profile.displayName
        );
      }
      const office = framing.collaboraDocument;
      const officeSource = office?.sourceCollaboraDocumentID;
      if (framing.type === CalloutFramingType.CollaboraDocument && file) {
        content = await importDocument(calloutsSetId, file);
      } else if (framing.type === CalloutFramingType.CollaboraDocument && officeSource) {
        const type = OFFICE_DOC_TYPE[office?.documentType ?? CollaboraDocumentType.Wordprocessing];
        content = await createDraft(
          { sourceDocument: officeSource },
          type,
          office?.displayName ?? framing.profile.displayName
        );
      }
      if (
        callout.settings?.contribution?.allowedTypes?.includes(CalloutContributionType.Whiteboard) &&
        !callout.taskBoard &&
        !defaults?.draftWhiteboardID &&
        defaults?.sourceWhiteboardID
      ) {
        responseDefault = await createDraft(
          { sourceDocument: defaults.sourceWhiteboardID },
          DocType.Excalidraw,
          defaults.defaultDisplayName ?? framing.profile.displayName
        );
      }
      const { blueprint, unsupported } = calloutBlueprint(callout, { content, responseDefault });
      if (unsupported.length > 0) notify(t(NOT_AVAILABLE_YET_KEY), 'warning');
      if (unsupported.includes('contributionDefaults.sourceWhiteboardID')) return;
      const { data } = await createPost({
        variables: {
          input: {
            parent: calloutsSetId,
            stage,
            blueprint,
            publish: callout.settings?.visibility === Visibility.Published,
            notify: callout.sendNotification,
          },
        },
      });
      const created = data?.createPost.node;
      if (!created) return;
      const tags = callout.framing.tags ?? [];
      if (tags.length > 0) await updatePost({ variables: { id: created.id, tags } });
      for (const { name, uri = '', description } of callout.framing.profile.referencesData ?? []) {
        await upsertLink({
          variables: { owner: created.id, role: 'reference', uri, title: name, description: description ?? undefined },
        });
      }
      for (const { link } of callout.contributions ?? []) {
        if (!link) continue;
        const { uri = '', profile } = link;
        const blueprint = linkResponseBlueprint({ uri, title: profile.displayName, description: profile.description });
        await createPost({ variables: { input: { parent: created.id, blueprint } } });
      }
      await client.refetchQueries({ include: ['SpaceTree', 'SpaceStageFeed', 'PostDetail', 'SpacePostResponses'] });
      return created;
    } finally {
      setIsCreating(false);
    }
  };

  return {
    handleCreateCallout,
    loading: loading || isCreating,
    canCreateCallout: canCreateCallout && !loading,
  };
};
