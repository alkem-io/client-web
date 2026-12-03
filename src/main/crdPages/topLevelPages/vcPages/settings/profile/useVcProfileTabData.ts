import { ApolloError } from '@apollo/client';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useRequestVisualUploadMutation,
  useV2UpdateUserProfileMutation,
  useV2UserProfileDeleteLinkMutation,
  useV2UserProfileSetLabelsMutation,
  useV2UserProfileUpsertLinkMutation,
  useV2VcProfileQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { UpdateAboutInput } from '@/core/apollo/generated-v2/graphql-schema';
import { useApolloErrorHandler, useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { error as logError } from '@/core/logging/sentry/log';
import { useNotification } from '@/core/ui/notifications/useNotification';
import type {
  VcProfileFormValues,
  VcProfileReference,
} from '@/crd/components/virtualContributor/settings/VCProfileTabView.types';
import type { ReferenceRow } from '@/crd/forms/references/ReferencesEditor';
import { fileIdFromUrl } from '@/crd/lib/utils';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { errorMessage, type TabUnsavedChanges } from '@/main/crdPages/utils/tabUnsavedChanges';
import { uploadNativeAvatar } from '@/main/crdPages/utils/uploadNativeFile';
import type { NativeUploadLimits } from '@/main/crdPages/utils/useNativeReferenceFileUpload';
import {
  countReferenceChanges,
  diffProfileReferences,
  newReferenceId,
  rebaseReferences,
  saveProfileChanges,
} from '../../../common/profileChanges';
import { mapVirtualContributorToProfileFormValues, vcProfileOf } from './vcProfileMapper';

const SCALAR_FIELDS = ['displayName', 'tagline', 'description'] as const;

export type AvatarCropConfig = {
  aspectRatio?: number;
  maxWidth?: number;
  minWidth?: number;
  maxHeight?: number;
  minHeight?: number;
};

export type PendingAvatarCrop = {
  file: File;
  config: AvatarCropConfig;
};

export type UseVcProfileTabDataResult = {
  vc: ReturnType<typeof vcProfileOf>;
  uploadLimits: NativeUploadLimits | undefined;
  values: VcProfileFormValues | null;
  loading: boolean;
  error: Error | null;
  uploadingAvatar: boolean;
  pendingAvatarCrop: PendingAvatarCrop | null;

  onChange: (patch: Partial<VcProfileFormValues>) => void;
  /** Replace the references list — the shared ReferencesEditor owns add/edit/remove + delete-confirm. */
  onReferencesChange: (rows: ReferenceRow[]) => void;
  onUploadAvatar: (file: File) => void;
  onAvatarCropComplete: (croppedFile: File, altText: string) => Promise<void>;
  onAvatarCropCancel: () => void;
  /** Every field is buffered and saved through the unsaved-changes bar (spec 097 Session 2026-10-22). */
  unsaved: TabUnsavedChanges;
  /** Increments on every `unsaved.reset()`; keys the references editor so a Discard drops its pending uploads. */
  resetGeneration: number;
};

/**
 * VC Profile tab data hook — saved through the tab-wide unsaved-changes bar,
 * like `useUserProfileTabData`. Every field lives in a local buffer over the
 * cache-derived server values (`saved`); `unsaved` counts the changed fields,
 * `saveAll` writes them all and `reset` drops the buffer back to `saved`. The
 * Keywords are saved as the whole declared label set.
 *
 * Avatar (FR-163, mirror of FR-024): file pick → opens
 * `ImageCropDialog` before requesting the native avatar upload.
 */
export const useVcProfileTabData = (vcId: string | undefined): UseVcProfileTabDataResult => {
  const {
    data,
    loading: queryLoading,
    error: queryError,
    refetch,
  } = useV2VcProfileQuery({ variables: { id: vcId ?? '' }, skip: !vcId });

  const vc = vcProfileOf(data);
  const saved: VcProfileFormValues | null = vc ? mapVirtualContributorToProfileFormValues(vc) : null;

  const [values, setValues] = useState<VcProfileFormValues | null>(null);
  const valuesRef = useRef<VcProfileFormValues | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [resetGeneration, setResetGeneration] = useState(0);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [pendingAvatarCrop, setPendingAvatarCrop] = useState<PendingAvatarCrop | null>(null);

  // Save failures show in the unsaved-changes bar, with the server's reason.
  const serverErrorMessage = useServerErrorMessage();
  const handleError = useApolloErrorHandler();
  const notify = useNotification();
  const { t } = useTranslation();
  const [updateProfile] = useV2UpdateUserProfileMutation();
  const [upsertLink] = useV2UserProfileUpsertLinkMutation();
  const [deleteLink] = useV2UserProfileDeleteLinkMutation();
  const [setLabels] = useV2UserProfileSetLabelsMutation();
  const [requestUpload] = useRequestVisualUploadMutation();

  useEffect(() => {
    if (saved && valuesRef.current === null) {
      valuesRef.current = saved;
      setValues(saved);
    }
  }, [saved]);

  const update = (apply: (base: VcProfileFormValues) => VcProfileFormValues) => {
    setValues(prev => {
      const base = prev ?? valuesRef.current;
      if (!base) return prev;
      const next = apply(base);
      valuesRef.current = next;
      return next;
    });
  };

  const onChange = (patch: Partial<VcProfileFormValues>) => update(base => ({ ...base, ...patch }));

  // The shared ReferencesEditor manages the references list (+ its own delete-confirm) and emits the
  // full list. New rows arrive without an `id`; a temp id marks them as creates.
  const onReferencesChange = (rows: ReferenceRow[]) =>
    update(base => ({
      ...base,
      references: rows.map((r, i) => ({
        id: r.id ?? newReferenceId(i),
        name: r.name,
        uri: r.uri,
        description: r.description ?? '',
      })),
    }));

  // ────────────────── Avatar (FR-163 — crop + commit) ──────────────────

  const onUploadAvatar = (file: File) => {
    if (!vcId || !valuesRef.current) return;
    const limits = data?.config.visualConstraints.find(constraint => constraint.name === 'avatar');
    setPendingAvatarCrop({
      file,
      config: {
        aspectRatio: limits?.aspectRatio ?? 1,
        maxWidth: limits?.maxWidth ?? undefined,
        minWidth: limits?.minWidth ?? undefined,
        maxHeight: limits?.maxHeight ?? undefined,
        minHeight: limits?.minHeight ?? undefined,
      },
    });
  };

  const onAvatarCropCancel = () => setPendingAvatarCrop(null);

  const onAvatarCropComplete = async (croppedFile: File, altText: string) => {
    if (!vcId || !valuesRef.current) return;
    setUploadingAvatar(true);
    try {
      await uploadNativeAvatar(requestUpload, vcId, croppedFile, altText);
      const avatar = aboutImage(vcProfileOf((await refetch()).data)?.about, 'avatar');
      if (avatar) update(base => ({ ...base, avatar: { ...avatar, altText: avatar.alternativeText ?? null } }));
      setPendingAvatarCrop(null);
    } catch (error) {
      if (error instanceof ApolloError) handleError(error);
      else {
        notify(t('apollo.errors.network.generic'), 'error');
        logError(error instanceof Error ? error : new Error(String(error)));
      }
    } finally {
      setUploadingAvatar(false);
    }
  };

  // ────────────────── Save / Discard (the unsaved-changes bar) ──────────────────

  const changedScalars = values && saved ? SCALAR_FIELDS.filter(f => values[f] !== saved[f]) : [];
  const keywordsChanged =
    values !== null && saved !== null && JSON.stringify(values.keywords.tags) !== JSON.stringify(saved.keywords.tags);
  const referenceChanges =
    values && saved
      ? diffProfileReferences<VcProfileReference>(values.references, saved.references)
      : { created: [], edited: [], removed: [] };
  const unsavedCount = changedScalars.length + (keywordsChanged ? 1 : 0) + countReferenceChanges(referenceChanges);

  const canSave = values !== null && Boolean(values.displayName.trim());

  const saveAll = async (): Promise<boolean> => {
    const current = valuesRef.current;
    if (!current || !saved || !vcId || unsavedCount === 0) return true;
    setSaving(true);
    setSaveError(null);

    const about: UpdateAboutInput = {};
    for (const field of changedScalars) about[field] = current[field];
    const writeLink = (ref: VcProfileReference, id?: string) =>
      upsertLink({
        variables: {
          owner: vcId,
          id,
          role: vc?.links.find(link => link.id === id)?.role ?? 'reference',
          uri: ref.uri,
          title: ref.name || 'reference',
          description: ref.description,
          file: fileIdFromUrl(ref.uri),
        },
      });
    const result = await saveProfileChanges({
      updateCore:
        changedScalars.length || referenceChanges.edited.length
          ? async () => {
              if (changedScalars.length) await updateProfile({ variables: { id: vcId, about } });
              for (const ref of referenceChanges.edited) await writeLink(ref, ref.id);
            }
          : null,
      tagsetsToCreate: keywordsChanged
        ? [
            {
              field: 'keywords',
              create: () => setLabels({ variables: { entity: vcId, name: 'keywords', values: current.keywords.tags } }),
            },
          ]
        : [],
      references: referenceChanges,
      createReference: ref => writeLink(ref),
      deleteReference: ref => deleteLink({ variables: { id: ref.id } }),
      describeError: error => serverErrorMessage(error, errorMessage(error)),
    });

    // Rebase the buffer on the fresh server values: what saved now matches the server, what
    // failed stays buffered so it stays counted and Save retries it.
    // A failed refresh leaves the buffer out of step with the server (references just created would
    // be created again on retry), so it fails the Save and the page offers a reload.
    let refreshError: string | null = null;
    const freshVc = vcProfileOf(
      (
        await refetch().catch(err => {
          refreshError = err instanceof Error ? err.message : String(err);
          return null;
        })
      )?.data
    );
    if (freshVc) {
      const fresh = mapVirtualContributorToProfileFormValues(freshVc);
      const next: VcProfileFormValues = { ...fresh, avatar: current.avatar };
      if (result.coreFailed) {
        for (const f of SCALAR_FIELDS) next[f] = current[f];
      }
      if (result.failedTagsets.length) next.keywords = current.keywords;
      next.references = rebaseReferences(fresh.references, referenceChanges, result);
      valuesRef.current = next;
      setValues(next);
    }

    setSaving(false);
    const firstError = result.firstError ?? refreshError;
    setSaveError(firstError);
    return firstError === null;
  };

  const reset = () => {
    setResetGeneration(generation => generation + 1);
    if (saved) {
      const next = { ...saved, avatar: valuesRef.current?.avatar ?? saved.avatar };
      valuesRef.current = next;
      setValues(next);
    }
    setSaveError(null);
  };

  return {
    vc,
    uploadLimits: data?.config.storage
      ? {
          maxFileSize: data.config.storage.maxFileSize,
          allowedMimeTypes: data.config.storage.allowedMime,
          canUpload: true,
        }
      : undefined,
    values,
    loading: queryLoading,
    error: queryError ?? null,
    uploadingAvatar,
    pendingAvatarCrop,
    onChange,
    onReferencesChange,
    onUploadAvatar,
    onAvatarCropComplete,
    onAvatarCropCancel,
    unsaved: { count: unsavedCount, canSave, saving, error: saveError, saveAll, reset },
    resetGeneration,
  };
};

export default useVcProfileTabData;
