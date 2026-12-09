import { ApolloError } from '@apollo/client';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useRequestVisualUploadMutation,
  useV2UpdateUserProfileMutation,
  useV2UserProfileDeleteLinkMutation,
  useV2UserProfileSetLabelsMutation,
  useV2UserProfileTabQuery,
  useV2UserProfileUpsertLinkMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { UpdateAboutInput, V2UserProfileTabQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { useApolloErrorHandler, useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { error as logError } from '@/core/logging/sentry/log';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { SOCIAL_LINK_KINDS } from '@/crd/components/contributor/settings/ProfileFormFields';
import type {
  UserProfileFormValues,
  UserProfileReference,
} from '@/crd/components/user/settings/UserProfileTabView.types';
import type { ReferenceRow } from '@/crd/forms/references/ReferencesEditor';
import { fileIdFromUrl } from '@/crd/lib/utils';
import { isValidPhoneOrEmpty } from '@/crd/lib/validators';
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
import { mapUserToProfileFormValues, REFERENCE_ROLE, type UserProfileQueryUser } from './userProfileMapper';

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

export type UseUserProfileTabDataResult = {
  values: UserProfileFormValues | null;
  loading: boolean;
  error: Error | null;
  uploadingAvatar: boolean;
  pendingAvatarCrop: PendingAvatarCrop | null;

  onChange: (patch: Partial<UserProfileFormValues>) => void;
  /** Replace the arbitrary references list — the shared ReferencesEditor owns add/edit/remove + delete-confirm. */
  onReferencesChange: (rows: ReferenceRow[]) => void;
  onUpdateRecognizedReference: (kind: 'linkedin' | 'bsky' | 'github', uri: string) => void;
  onUploadAvatar: (file: File) => void;
  onAvatarCropComplete: (croppedFile: File, altText: string) => void;
  onAvatarCropCancel: () => void;
  /** Every field is buffered and saved through the unsaved-changes bar (spec 097 Session 2026-10-22). */
  unsaved: TabUnsavedChanges;
  /** Increments on every `unsaved.reset()`; keys the references editor so a Discard drops its pending uploads. */
  resetGeneration: number;
  /** The platform's file limits (Config.storage) for the reference files; undefined until read. */
  uploadLimits: NativeUploadLimits | undefined;
};

const SCALAR_FIELDS = ['displayName', 'firstName', 'lastName', 'tagline', 'city', 'country', 'bio'] as const;
const TAGSET_FIELDS = ['skills', 'keywords'] as const;

const userOf = (data: V2UserProfileTabQuery | undefined): UserProfileQueryUser | undefined =>
  data?.node && 'firstName' in data.node ? data.node : undefined;

const allReferences = (values: UserProfileFormValues) => [
  ...values.references,
  ...SOCIAL_LINK_KINDS.map(kind => values.recognizedReferences[kind]),
];

/**
 * User Profile tab data hook — saved through the tab-wide unsaved-changes bar.
 *
 * Every field lives in a local buffer over the cache-derived server values
 * (`saved`); `unsaved` counts the changed fields, `saveAll` writes them all
 * and `reset` drops the buffer back to `saved`. Avatar uploads stay immediate
 * (the crop dialog's Save IS the commit).
 */
export const useUserProfileTabData = (userId: string | undefined): UseUserProfileTabDataResult => {
  const { t } = useTranslation('crd-contributorSettings');
  const { t: tCommon } = useTranslation();
  const {
    data,
    loading: queryLoading,
    error: queryError,
    refetch,
  } = useV2UserProfileTabQuery({ variables: { id: userId ?? '' }, skip: !userId });

  const user = userOf(data);
  const saved: UserProfileFormValues | null = user ? mapUserToProfileFormValues(user) : null;

  const [values, setValues] = useState<UserProfileFormValues | null>(null);
  const valuesRef = useRef<UserProfileFormValues | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [resetGeneration, setResetGeneration] = useState(0);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [pendingAvatarCrop, setPendingAvatarCrop] = useState<PendingAvatarCrop | null>(null);

  // Save failures show in the unsaved-changes bar, with the server's reason; the native client has no global error link.
  const serverErrorMessage = useServerErrorMessage();
  const handleError = useApolloErrorHandler();
  const notify = useNotification();
  const [updateProfile] = useV2UpdateUserProfileMutation();
  const [upsertLink] = useV2UserProfileUpsertLinkMutation();
  const [deleteLink] = useV2UserProfileDeleteLinkMutation();
  const [setLabels] = useV2UserProfileSetLabelsMutation();
  const [requestUpload] = useRequestVisualUploadMutation();

  // Seed the local buffer once when the query first resolves. Subsequent
  // cache updates flow through `saved` for change detection, but never
  // overwrite the user's edits.
  useEffect(() => {
    if (saved && valuesRef.current === null) {
      valuesRef.current = saved;
      setValues(saved);
    }
  }, [saved]);

  const update = (apply: (base: UserProfileFormValues) => UserProfileFormValues) => {
    setValues(prev => {
      const base = prev ?? valuesRef.current;
      if (!base) return prev;
      const next = apply(base);
      valuesRef.current = next;
      return next;
    });
  };

  const onChange = (patch: Partial<UserProfileFormValues>) => update(base => ({ ...base, ...patch }));

  // The shared ReferencesEditor manages the arbitrary references list (+ its own delete-confirm) and
  // emits the full list. New rows arrive without an `id`; a temp id marks them as creates.
  const onReferencesChange = (rows: ReferenceRow[]) =>
    update(base => ({
      ...base,
      references: rows.map((r, i) => ({
        id: r.id ?? newReferenceId(i),
        name: r.name,
        uri: r.uri,
        description: r.description ?? '',
        recognized: false,
      })),
    }));

  const onUpdateRecognizedReference = (kind: 'linkedin' | 'bsky' | 'github', uri: string) =>
    update(base => {
      const current = base.recognizedReferences[kind] ?? {
        id: '',
        name: kind,
        uri: '',
        description: '',
        recognized: true,
      };
      return { ...base, recognizedReferences: { ...base.recognizedReferences, [kind]: { ...current, uri } } };
    });

  // ────────────────── Avatar (FR-024 — crop + commit) ──────────────────
  // Picking a file opens the CRD `ImageCropDialog` first. Only the dialog's onSave (cropped file + alt text) uploads:
  // requestUpload on the user for the avatar slot, then the PUT publishes and attaches it (S28-UPLOAD-TICKET-GRANT).
  // The crop limits are the avatar slot's Config.visualConstraints.

  const onUploadAvatar = (file: File) => {
    if (!userId || !valuesRef.current) return;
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

  const uploadAvatar = async (owner: string, file: File, altText: string) => {
    await uploadNativeAvatar(requestUpload, owner, file, altText);
    // Read the slot back: the form and the cache show the server's file.
    const { data: fresh } = await refetch();
    return aboutImage(userOf(fresh)?.about, 'avatar');
  };

  const onAvatarCropComplete = (croppedFile: File, altText: string) => {
    setPendingAvatarCrop(null);
    if (!userId || !valuesRef.current) return;
    // Optimistically reflect the user-provided alt text in the local buffer.
    update(base => ({ ...base, avatar: { ...base.avatar, altText } }));
    setUploadingAvatar(true);
    void uploadAvatar(userId, croppedFile, altText)
      .then(uploaded => {
        if (uploaded) {
          update(base => ({
            ...base,
            avatar: { id: uploaded.id, uri: uploaded.uri, altText: uploaded.alternativeText ?? null },
          }));
        }
      })
      .catch(err => {
        if (err instanceof ApolloError) {
          handleError(err);
          return;
        }
        // The byte PUT to the file service failed: shown with the transport wording, and logged.
        notify(tCommon('apollo.errors.network.generic'), 'error');
        logError(err instanceof Error ? err : new Error(String(err)));
      })
      .finally(() => setUploadingAvatar(false));
  };

  // ────────────────── Save / Discard (the unsaved-changes bar) ──────────────────

  const changedScalars = values && saved ? SCALAR_FIELDS.filter(f => values[f] !== saved[f]) : [];
  const phoneChanged = values?.phone != null && saved?.phone != null && values.phone !== saved.phone;
  const changedTagsets =
    values && saved ? TAGSET_FIELDS.filter(f => JSON.stringify(values[f].tags) !== JSON.stringify(saved[f].tags)) : [];
  const referenceChanges =
    values && saved
      ? diffProfileReferences<UserProfileReference>(allReferences(values), allReferences(saved))
      : { created: [], edited: [], removed: [] };
  const unsavedCount =
    changedScalars.length + Number(phoneChanged) + changedTagsets.length + countReferenceChanges(referenceChanges);

  // The phone field sits in the collapsed Social Links section, so its error may be out of sight.
  const saveBlockedReason = (() => {
    if (!values) return undefined;
    if (!values.displayName.trim()) return t('user.profile.identity.displayName.required');
    if (!values.firstName.trim()) return t('user.profile.identity.firstName.required');
    if (!values.lastName.trim()) return t('user.profile.identity.lastName.required');
    if (values.phone !== null && !isValidPhoneOrEmpty(values.phone))
      return t('user.profile.socialLinks.phoneInvalidSaveBlocked');
    return undefined;
  })();
  const canSave = values !== null && saveBlockedReason === undefined;

  // The stored role and title of each saved link: an edit keeps them (a tile's title is not shown in the form).
  const savedLinks = new Map((user?.links ?? []).map(link => [link.id, link] as const));
  const linkRole = (ref: UserProfileReference) =>
    savedLinks.get(ref.id)?.role ?? (ref.recognized ? ref.name : REFERENCE_ROLE);
  const linkTitle = (ref: UserProfileReference) =>
    ref.recognized ? (savedLinks.get(ref.id)?.title ?? ref.name) : ref.name || REFERENCE_ROLE;

  const saveAll = async (): Promise<boolean> => {
    const current = valuesRef.current;
    if (!current || !saved || !userId || unsavedCount === 0) return true;
    setSaving(true);
    setSaveError(null);

    // One updateActor for every changed name and about field; the names are the user's identity fields.
    const about: UpdateAboutInput = {};
    const fields: Record<string, string> = {};
    if (current.firstName !== saved.firstName) fields.firstName = current.firstName;
    if (current.lastName !== saved.lastName) fields.lastName = current.lastName;
    if (saved.phone !== null && current.phone !== null && current.phone !== saved.phone) fields.phone = current.phone;
    if (current.displayName !== saved.displayName) about.displayName = current.displayName;
    if (current.tagline !== saved.tagline) about.tagline = current.tagline;
    if (current.bio !== saved.bio) about.description = current.bio;
    if (current.city !== saved.city || current.country !== saved.country) {
      // location replaces the whole stored object: keep its other parts (address lines, postal code, geo).
      about.location = { ...(user?.about.location ?? {}), city: current.city, country: current.country };
    }
    const hasProfile = Object.keys(about).length > 0 || Object.keys(fields).length > 0;
    // id undefined creates the link; a saved link's id patches it.
    const writeLink = (ref: UserProfileReference, id: string | undefined) =>
      upsertLink({
        variables: {
          owner: userId,
          id,
          role: linkRole(ref),
          uri: ref.uri,
          title: linkTitle(ref),
          description: ref.description,
          file: fileIdFromUrl(ref.uri),
        },
      });

    const result = await saveProfileChanges({
      // The edited links ride with the core update, so a failure keeps them buffered with it.
      updateCore:
        hasProfile || referenceChanges.edited.length
          ? async () => {
              if (hasProfile) {
                await updateProfile({
                  variables: {
                    id: userId,
                    about: Object.keys(about).length ? about : undefined,
                    fields: Object.keys(fields).length ? fields : undefined,
                  },
                });
              }
              for (const ref of referenceChanges.edited) {
                // An emptied social tile removes its link: the server keeps no tile without a URL (about/source.sql:24).
                await (ref.recognized && ref.uri.trim() === ''
                  ? deleteLink({ variables: { id: ref.id } })
                  : writeLink(ref, ref.id));
              }
            }
          : null,
      // Skills and keywords are whole label sets (core.skills, core.keywords): each changed one is replaced.
      tagsetsToCreate: changedTagsets.map(field => ({
        field,
        create: () => setLabels({ variables: { entity: userId, name: field, values: current[field].tags } }),
      })),
      references: referenceChanges,
      createReference: ref => writeLink(ref, undefined),
      deleteReference: ref => deleteLink({ variables: { id: ref.id } }),
      describeError: error => serverErrorMessage(error, errorMessage(error)),
    });

    // Rebase the buffer on the fresh server values: what saved now matches the server, what
    // failed stays buffered so it stays counted and Save retries it.
    // A failed refresh leaves the buffer out of step with the server (references just created would
    // be created again on retry), so it fails the Save and the page offers a reload.
    let refreshError: string | null = null;
    const freshUser = userOf(
      (
        await refetch().catch(err => {
          refreshError = err instanceof Error ? err.message : String(err);
          return null;
        })
      )?.data
    );
    if (freshUser) {
      const fresh = mapUserToProfileFormValues(freshUser);
      const next: UserProfileFormValues = { ...fresh, avatar: current.avatar };
      if (result.coreFailed) {
        for (const f of SCALAR_FIELDS) next[f] = current[f];
        if (fresh.phone !== null) next.phone = current.phone;
      }
      for (const f of TAGSET_FIELDS) {
        if (result.failedTagsets.includes(f)) next[f] = current[f];
      }
      const rows = rebaseReferences(
        allReferences(fresh).filter((r): r is UserProfileReference => Boolean(r?.id)),
        referenceChanges,
        result
      );
      next.references = rows.filter(r => !r.recognized);
      next.recognizedReferences = { ...fresh.recognizedReferences };
      for (const kind of SOCIAL_LINK_KINDS) {
        const row = rows.find(r => r.recognized && r.name.toLowerCase() === kind);
        if (row) next.recognizedReferences[kind] = row;
      }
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
    values,
    loading: queryLoading,
    error: queryError ?? null,
    uploadingAvatar,
    pendingAvatarCrop,
    onChange,
    onReferencesChange,
    onUpdateRecognizedReference,
    onUploadAvatar,
    onAvatarCropComplete,
    onAvatarCropCancel,
    unsaved: { count: unsavedCount, canSave, saveBlockedReason, saving, error: saveError, saveAll, reset },
    resetGeneration,
    // The server decides each upload (FILE_UPLOAD on the user); the platform limits are the pre-checks.
    uploadLimits: data?.config.storage
      ? {
          maxFileSize: data.config.storage.maxFileSize,
          allowedMimeTypes: data.config.storage.allowedMime,
          canUpload: true,
        }
      : undefined,
  };
};

export default useUserProfileTabData;
