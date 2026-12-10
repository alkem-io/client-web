import { ApolloError } from '@apollo/client';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useRequestVisualUploadMutation,
  useV2OrganizationProfileTabQuery,
  useV2UpdateUserProfileMutation,
  useV2UserProfileDeleteLinkMutation,
  useV2UserProfileSetLabelsMutation,
  useV2UserProfileUpsertLinkMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { UpdateAboutInput, V2OrganizationProfileTabQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useApolloErrorHandler, useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { SOCIAL_LINK_KINDS } from '@/crd/components/contributor/settings/ProfileFormFields';
import type { ReferenceRow } from '@/crd/forms/references/ReferencesEditor';
import { fileIdFromUrl } from '@/crd/lib/utils';
import { isValidEmailOrEmpty, isValidUrlOrEmpty } from '@/crd/lib/validators';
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
import {
  mapOrganizationToProfileFormValues,
  type OrgProfileFormValues,
  type OrgProfileReference,
} from './orgProfileMapper';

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

export type UseOrgProfileTabDataResult = {
  values: OrgProfileFormValues | null;
  loading: boolean;
  error: Error | null;
  uploadLimits: NativeUploadLimits | undefined;
  uploadingAvatar: boolean;
  pendingAvatarCrop: PendingAvatarCrop | null;

  onChange: (patch: Partial<OrgProfileFormValues>) => void;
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
};

const PROFILE_FIELDS = ['displayName', 'tagline', 'description', 'city', 'country'] as const;
const ORG_FIELDS = ['contactEmail', 'domain', 'legalEntityName', 'website'] as const;
const SCALAR_FIELDS = [...PROFILE_FIELDS, ...ORG_FIELDS] as const;
const TAGSET_FIELDS = ['keywords', 'capabilities'] as const;

const organizationOf = (data?: V2OrganizationProfileTabQuery) =>
  data?.node?.__typename === 'Organization' ? data.node : undefined;

const allReferences = (values: OrgProfileFormValues) => [
  ...values.references,
  ...SOCIAL_LINK_KINDS.map(kind => values.recognizedReferences[kind]),
];

/**
 * Org Profile tab data hook — saved through the tab-wide unsaved-changes bar,
 * like `useUserProfileTabData`. Every field lives in a local buffer over the
 * cache-derived server values (`saved`); `unsaved` counts the changed fields,
 * `saveAll` writes them all and `reset` drops the buffer back to `saved`.
 * Keywords and Capabilities are separate named tagsets, lazily created on the
 * first Save. Logo uploads stay immediate (the crop dialog's Save IS the commit).
 */
export const useOrgProfileTabData = (organizationId: string | undefined): UseOrgProfileTabDataResult => {
  const {
    data,
    loading: queryLoading,
    error: queryError,
    refetch,
  } = useV2OrganizationProfileTabQuery({
    variables: { id: organizationId ?? '' },
    skip: !organizationId,
    context: OWN_ERROR_HANDLING,
  });

  const org = organizationOf(data);
  const saved: OrgProfileFormValues | null = org ? mapOrganizationToProfileFormValues(org) : null;

  const [values, setValues] = useState<OrgProfileFormValues | null>(null);
  const valuesRef = useRef<OrgProfileFormValues | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [refreshRequired, setRefreshRequired] = useState(false);
  const [resetGeneration, setResetGeneration] = useState(0);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [pendingAvatarCrop, setPendingAvatarCrop] = useState<PendingAvatarCrop | null>(null);

  // Save failures show in the unsaved-changes bar, with the server's reason.
  const serverErrorMessage = useServerErrorMessage();
  const [updateOrganization] = useV2UpdateUserProfileMutation({ context: OWN_ERROR_HANDLING });
  const [upsertLink] = useV2UserProfileUpsertLinkMutation({ context: OWN_ERROR_HANDLING });
  const [deleteLink] = useV2UserProfileDeleteLinkMutation({ context: OWN_ERROR_HANDLING });
  const [setLabels] = useV2UserProfileSetLabelsMutation({ context: OWN_ERROR_HANDLING });
  const [requestUpload] = useRequestVisualUploadMutation({ context: OWN_ERROR_HANDLING });
  const handleError = useApolloErrorHandler();
  const notify = useNotification();
  const { t } = useTranslation();

  useEffect(() => {
    if (saved && valuesRef.current?.organizationId !== saved.organizationId) {
      valuesRef.current = saved;
      setValues(saved);
      setRefreshRequired(false);
    }
  }, [saved]);

  const update = (apply: (base: OrgProfileFormValues) => OrgProfileFormValues) => {
    setValues(prev => {
      const base = prev ?? valuesRef.current;
      if (!base) return prev;
      const next = apply(base);
      valuesRef.current = next;
      return next;
    });
  };

  const onChange = (patch: Partial<OrgProfileFormValues>) => update(base => ({ ...base, ...patch }));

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

  const onUploadAvatar = (file: File) => {
    if (!organizationId || !valuesRef.current) return;
    const limits = data?.config.visualConstraints?.find(constraint => constraint.name === 'avatar');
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

  const onAvatarCropComplete = (file: File, altText: string) => {
    setPendingAvatarCrop(null);
    if (!organizationId || !valuesRef.current) return;
    setUploadingAvatar(true);
    void uploadNativeAvatar(requestUpload, organizationId, file, altText)
      .then(async () => {
        const { data: latest } = await refetch();
        const avatar = aboutImage(organizationOf(latest)?.about, 'avatar');
        if (avatar)
          update(base => ({
            ...base,
            avatar: { id: avatar.id, uri: avatar.uri, altText: avatar.alternativeText ?? null },
          }));
      })
      .catch(error => {
        if (error instanceof ApolloError) handleError(error);
        else notify(t('apollo.errors.network.generic'), 'error');
      })
      .finally(() => setUploadingAvatar(false));
  };

  // ────────────────── Save / Discard (the unsaved-changes bar) ──────────────────

  const changedScalars = values && saved ? SCALAR_FIELDS.filter(f => values[f] !== saved[f]) : [];
  const changedTagsets =
    values && saved ? TAGSET_FIELDS.filter(f => JSON.stringify(values[f].tags) !== JSON.stringify(saved[f].tags)) : [];
  const referenceChanges =
    values && saved
      ? diffProfileReferences<OrgProfileReference>(allReferences(values), allReferences(saved))
      : { created: [], edited: [], removed: [] };
  const unsavedCount = changedScalars.length + changedTagsets.length + countReferenceChanges(referenceChanges);

  const canSave =
    values !== null &&
    !refreshRequired &&
    Boolean(values.displayName.trim()) &&
    isValidEmailOrEmpty(values.contactEmail) &&
    isValidUrlOrEmpty(values.website);

  const saveAll = async (): Promise<boolean> => {
    const current = valuesRef.current;
    if (refreshRequired) return false;
    if (!current || !saved || !org || !organizationId || unsavedCount === 0) return true;
    setSaving(true);
    setSaveError(null);

    const fields: Record<string, string> = {};
    for (const field of ORG_FIELDS) {
      if (current[field] !== saved[field]) fields[field === 'legalEntityName' ? 'legalName' : field] = current[field];
    }
    const about: UpdateAboutInput = {};
    if (current.displayName !== saved.displayName) about.displayName = current.displayName;
    if (current.tagline !== saved.tagline) about.tagline = current.tagline;
    if (current.description !== saved.description) about.description = current.description;
    if (current.city !== saved.city || current.country !== saved.country) {
      // The location patch accepts only city and country; the server rebuilds the stored location from them.
      about.location = { city: current.city, country: current.country };
    }
    const hasProfile = Object.keys(about).length > 0 || Object.keys(fields).length > 0;
    const writeLink = (ref: OrgProfileReference, id?: string) => {
      const previous = org.links.find(link => link.id === id);
      return upsertLink({
        variables: {
          owner: organizationId,
          id,
          role: previous?.role ?? (ref.recognized ? ref.name : 'reference'),
          uri: ref.uri,
          title: ref.recognized ? (previous?.title ?? ref.name) : ref.name || 'reference',
          description: ref.description,
          file: previous?.uri === ref.uri ? previous.file?.id : fileIdFromUrl(ref.uri),
        },
      });
    };
    const result = await saveProfileChanges({
      updateCore:
        hasProfile || referenceChanges.edited.length
          ? async () => {
              if (hasProfile) await updateOrganization({ variables: { id: organizationId, about, fields } });
              for (const ref of referenceChanges.edited) {
                await (ref.recognized && ref.uri.trim() === ''
                  ? deleteLink({ variables: { id: ref.id } })
                  : writeLink(ref, ref.id));
              }
            }
          : null,
      tagsetsToCreate: changedTagsets.map(field => ({
        field,
        create: () =>
          setLabels({
            variables: {
              entity: organizationId,
              name: field === 'keywords' ? 'tags' : field,
              values: current[field].tags,
            },
          }),
      })),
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
    const freshOrg = organizationOf(
      (
        await refetch().catch(err => {
          refreshError = errorMessage(err);
          return null;
        })
      )?.data
    );
    if (freshOrg) {
      const fresh = mapOrganizationToProfileFormValues(freshOrg);
      const next: OrgProfileFormValues = { ...fresh, avatar: current.avatar };
      if (result.coreFailed) {
        for (const f of SCALAR_FIELDS) next[f] = current[f];
      }
      for (const f of TAGSET_FIELDS) {
        if (result.failedTagsets.includes(f)) next[f] = current[f];
      }
      const rows = rebaseReferences(
        allReferences(fresh).filter((r): r is OrgProfileReference => Boolean(r?.id)),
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
    } else {
      setRefreshRequired(true);
      refreshError ??= t('apollo.errors.userMessages.operations.notAvailableYet');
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

  const storage = data?.config.storage;
  const uploadLimits =
    storage && org
      ? {
          maxFileSize: storage.maxFileSize,
          allowedMimeTypes: storage.allowedMime,
          canUpload: org.can.privileges.includes('FILE_UPLOAD'),
        }
      : undefined;
  return {
    values,
    uploadLimits,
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
    unsaved: { count: unsavedCount, canSave, saving, error: saveError, saveAll, reset },
    resetGeneration,
  };
};

export default useOrgProfileTabData;
