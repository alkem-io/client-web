import { useApolloClient } from '@apollo/client';
import { useEffect, useState } from 'react';
import {
  SpacePageDocument,
  useSpaceSettingsApplyGuidelinesTemplateMutation,
  useSpaceSettingsDeleteLinkMutation,
  useSpaceSettingsUpdateGuidelinesMutation,
  useSpaceSettingsUpsertLinkMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { CommunityGuidelinesEditorValue } from '@/crd/components/space/settings/CommunityGuidelinesEditor';
import { facetLinks } from '@/domain/space/about/aboutFacets';
import { pageSpace } from '@/domain/space/context/spacePageShellMapper';
import { spacePageVariables, useSpacePageData } from '@/domain/space/hooks/useSpacePage';
import { useStorageConfigContext } from '@/domain/storage/StorageBucket/StorageConfigContext';
import { nativeGuidelines } from '@/main/crdPages/space/dataMappers/spacePageDataMapper';
import { useReportTemplateFailure } from '@/main/crdPages/templates/settingsTemplates/useReportTemplateFailure';
import { useUploadGate } from '@/main/crdPages/utils/tabUnsavedChanges';
import { useReferenceFileUpload } from '@/main/crdPages/utils/useReferenceFileUpload';

export type UseCommunityGuidelinesDataResult = ReturnType<typeof useCommunityGuidelinesData>;

/** L045: Space.guidelines and the guidelines link role, already read by the native Space page. */
export function useCommunityGuidelinesData(spaceId: string | undefined) {
  const client = useApolloClient();
  const report = useReportTemplateFailure();
  const space = pageSpace(useSpacePageData(spaceId, 'space')?.node, spaceId);
  const guidelines = nativeGuidelines(space);
  const serverValue: CommunityGuidelinesEditorValue = {
    title: guidelines?.displayName ?? '',
    body: guidelines?.description ?? '',
    references: facetLinks(space?.about.facets, 'guidelines').map(link => ({
      id: link.id,
      name: link.title ?? '',
      uri: link.uri,
      description: link.description ?? undefined,
    })),
  };
  const signature = JSON.stringify(serverValue);
  const [localValue, setLocalValue] = useState<CommunityGuidelinesEditorValue>();
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => setLocalValue(undefined), [spaceId, signature]);
  // Incremented by each onReset; keys the references editor so a Discard drops its row state.
  const [resetGeneration, setResetGeneration] = useState(0);

  const [update] = useSpaceSettingsUpdateGuidelinesMutation();
  const [upsertLink] = useSpaceSettingsUpsertLinkMutation();
  const [deleteLink] = useSpaceSettingsDeleteLinkMutation();
  const [apply] = useSpaceSettingsApplyGuidelinesTemplateMutation();
  const {
    onFileUpload: onReferenceFileUpload,
    accept: referenceUploadAccept,
    uploading: referenceUploading,
  } = useReferenceFileUpload(useStorageConfigContext());
  const withUploadGate = useUploadGate();

  const value = localValue ?? serverValue;
  const isDirty = !!localValue && JSON.stringify(localValue) !== signature;
  // Save waits for a reference file upload that has not settled (#10552).
  const canSave = withUploadGate(
    { canSave: Boolean(space?.can.update && isDirty && !submitting) },
    referenceUploading
  ).canSave;
  const refresh = (id: string) =>
    client.query({
      query: SpacePageDocument,
      variables: spacePageVariables(id, ['space']),
      fetchPolicy: 'network-only',
    });

  const onSave = async () => {
    if (!spaceId || !canSave) return;
    setSubmitting(true);
    try {
      if (value.title !== serverValue.title || value.body !== serverValue.body) {
        await update({
          variables: {
            id: spaceId,
            guidelines: { displayName: value.title, description: value.body },
          },
        });
      }
      const before = new Map(serverValue.references.map(link => [link.id, link]));
      for (const link of value.references) {
        const previous = before.get(link.id);
        before.delete(link.id);
        if (previous?.uri === link.uri && previous?.name === link.name && previous?.description === link.description) {
          continue;
        }
        await upsertLink({
          variables: {
            owner: spaceId,
            id: previous?.id,
            role: 'guidelines',
            uri: link.uri,
            title: link.name,
            description: link.description,
          },
        });
      }
      for (const link of before.values()) {
        if (link.id) await deleteLink({ variables: { id: link.id } });
      }
      if (JSON.stringify(value.references) !== JSON.stringify(serverValue.references)) await refresh(spaceId);
      setLocalValue(undefined);
    } catch (cause) {
      report(cause);
    } finally {
      setSubmitting(false);
    }
  };

  const onApplyTemplate = async (template: string) => {
    if (!spaceId || !space?.can.update || submitting) return false;
    setSubmitting(true);
    try {
      await apply({ variables: { space: spaceId, template } });
      await refresh(spaceId);
      return true;
    } catch (cause) {
      report(cause);
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  return {
    value,
    loading: !!spaceId && !space,
    submitting,
    isDirty,
    canSave,
    onChange: (patch: Partial<CommunityGuidelinesEditorValue>) => setLocalValue({ ...value, ...patch }),
    onSave,
    onReset: () => {
      setLocalValue(undefined);
      setResetGeneration(generation => generation + 1);
    },
    resetGeneration,
    onApplyTemplate,
    hasContent: Boolean(value.title || value.body || value.references.length),
    onReferenceFileUpload,
    /** Whether a reference file upload has not settled yet; Save and the template actions wait for it. */
    referenceUploading,
    referenceUploadAccept,
  };
}
