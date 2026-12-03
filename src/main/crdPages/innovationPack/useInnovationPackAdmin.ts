import { useEffect, useRef, useState, useTransition } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useNativePackAdminQuery,
  useNativePackDeleteReferenceMutation,
  useNativePackUpsertReferenceMutation,
  useNativeUpdatePackMutation,
  useRequestVisualUploadMutation,
  useV2UserProfileSetLabelsMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { ImageCropConfig } from '@/crd/components/common/ImageCropDialog';
import type {
  InnovationPackFormErrors,
  InnovationPackFormProps,
  InnovationPackFormValues,
} from '@/crd/components/innovationPack/types';
import type { MarkdownUploadProps } from '@/crd/forms/markdown/MarkdownEditor';
import { fileIdFromUrl } from '@/crd/lib/utils';
import { useReportTemplateFailure } from '@/main/crdPages/templates/settingsTemplates/useReportTemplateFailure';
import type { TemplateMarkdownUploadByIntent } from '@/main/crdPages/templates/useTemplateForms';
import { useTemplatesManager } from '@/main/crdPages/templates/useTemplatesManager';
import { uploadNativeAvatar } from '@/main/crdPages/utils/uploadNativeFile';
import { useNativeReferenceFileUpload } from '@/main/crdPages/utils/useNativeReferenceFileUpload';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';
import { toRouterPath } from './innovationPackAccess';
import {
  type InnovationPackBasics,
  type InnovationPackDetail,
  mapNativePackToAdmin,
  toPackUpdate,
} from './innovationPackMapper';

/**
 * Stable, comparable snapshot of the form values. `avatarFile` is a `File`
 * (not JSON-serialisable in a meaningful way), so it's reduced to a name+size
 * key — picking a new avatar therefore registers as a change.
 */
const dirtySnapshot = (v: InnovationPackFormValues): string =>
  JSON.stringify({ ...v, avatarFile: v.avatarFile ? `${v.avatarFile.name}:${v.avatarFile.size}` : undefined });

export type UseInnovationPackAdminResult = {
  loading: boolean;
  notFound: boolean;
  /**
   * Loaded, but the viewer may not edit this pack — neither the owner's `Update`
   * nor Platform Support's `PlatformSupportOrgResources` (027 R-F.2: a user-hosted
   * pack reports neither to Support). The page redirects to `deniedRedirectTo`,
   * mirroring the hub settings guard (FR-027b) instead of rendering a form whose
   * save can only fail.
   */
  denied: boolean;
  /** The pack's public profile as an in-app PATH (never the absolute `profile.url`) — where a denied viewer is sent. */
  deniedRedirectTo: string | undefined;
  innovationPackId: string | undefined;
  pack: InnovationPackBasics | undefined;
  /** Pack details extended (form values, provider name, ids). `undefined` while loading. */
  detail: InnovationPackDetail | undefined;
  /** Holder-agnostic templates manager bound to this pack's templates set. */
  tm: ReturnType<typeof useTemplatesManager>;
  /** Pack edit form (controlled). Render via `<InnovationPackForm {...form} />`. */
  form: InnovationPackFormProps;
  /** Avatar crop dialog state — drives `<ImageCropDialog>` at the page level. `null` ⇒ closed. */
  pendingAvatarCrop: { file: File; config: ImageCropConfig } | null;
  /** Stage the cropped avatar (+ alt text) into the form; closes the crop dialog. Upload happens on Save. */
  onAvatarCropComplete: (croppedFile: File, altText: string) => void;
  /** Dismiss the crop dialog without staging anything. */
  onAvatarCropCancel: () => void;
};

/**
 * Drives {@link CrdInnovationPackAdminPage}. Resolves the pack id from the route
 * (`<pack.profile.url>/settings`), loads the pack + its templates set, runs the
 * holder-agnostic {@link useTemplatesManager} for the templates surface, and now
 * (US7) owns the pack-details edit form lifecycle as well.
 *
 * The edit form sends a single save event; the hook fans it out across the
 * mutations the legacy code used:
 *  - `updateInnovationPack` for `listedInStore` / `searchVisibility` / `profileData`
 *    (displayName, description, tagset, **existing** references with an `ID`).
 *  - `createReferenceOnProfile` for each NEW reference (no `id`).
 *  - `deleteReference` for each removed reference.
 *  - `uploadVisual` for the queued avatar file (if any).
 *
 * Page access is the gate — no per-type authz. The legacy template deep-link
 * (`<pack.profile.url>/settings/<templateId>`) is preserved: in CRD it opens
 * that template's read-only Preview dialog (the legacy "pack deep-link →
 * straight to Edit" behaviour is intentionally dropped).
 */
export type UseInnovationPackAdminArgs = {
  /** Markdown image-upload wiring per intent for the templates manager. */
  templatesMarkdownUpload?: TemplateMarkdownUploadByIntent;
  /** Markdown image-upload wiring for the pack-details description editor (edit-only). */
  descriptionUpload?: MarkdownUploadProps;
};

export function useInnovationPackAdmin({
  templatesMarkdownUpload,
  descriptionUpload,
}: UseInnovationPackAdminArgs = {}): UseInnovationPackAdminResult {
  const { t } = useTranslation('crd-templates');
  const { innovationPackId, templateId, loading: resolvingUrl } = useUrlResolver();

  const {
    data,
    loading: loadingPack,
    error: packError,
    refetch,
  } = useNativePackAdminQuery({
    variables: { id: innovationPackId ?? '' },
    skip: !innovationPackId,
  });
  const report = useReportTemplateFailure();
  const nativePack = data?.node?.__typename === 'InnovationPack' ? data.node : undefined;
  const { basics: pack, detail } = nativePack ? mapNativePackToAdmin(nativePack) : {};
  const limits = data?.config.storage;
  const referenceUpload = useNativeReferenceFileUpload(
    innovationPackId,
    limits
      ? {
          maxFileSize: limits.maxFileSize,
          allowedMimeTypes: limits.allowedMime,
          canUpload: Boolean(nativePack?.can.update),
        }
      : undefined
  );
  const {
    onFileUpload: onReferenceFileUpload,
    accept: referenceUploadAccept,
    uploading: referenceUploading,
  } = referenceUpload;

  useEffect(() => {
    if (packError) report(packError);
  }, [packError]);
  const tm = useTemplatesManager({
    holderKind: 'innovationPack',
    templatesSetId: undefined,
    scopeId: innovationPackId,
    markdownUpload: templatesMarkdownUpload,
    referenceUpload: {
      onFileUpload: onReferenceFileUpload,
      accept: referenceUploadAccept,
      uploading: referenceUploading,
    },
  });

  // Open the deep-linked template's Preview dialog once it (and the templates set) resolve.
  const [deepLinkedTemplateId, setDeepLinkedTemplateId] = useState<string | null>(null);
  useEffect(() => {
    if (!templateId || templateId === deepLinkedTemplateId || tm.loading) return;
    if (!tm.categories.some(category => category.templates.some(template => template.id === templateId))) return;
    setDeepLinkedTemplateId(templateId);
    tm.onTemplateAction(templateId, 'preview');
  }, [templateId, deepLinkedTemplateId, tm]);

  // ────────────────── Form state ──────────────────

  const [values, setValues] = useState<InnovationPackFormValues | null>(null);
  const valuesRef = useRef<InnovationPackFormValues | null>(null);
  const seededPack = useRef<string | undefined>(undefined);
  const [submitting, startSubmitting] = useTransition();
  const [pendingSubmit, setPendingSubmit] = useState(false);
  // Raw picked avatar awaiting crop; the cropped result is staged into `value.avatarFile`.
  const [pendingAvatarCrop, setPendingAvatarCrop] = useState<{ file: File; config: ImageCropConfig } | null>(null);

  // Seed once when the query first resolves. After that, the local buffer wins
  // (the user can edit freely; saves go straight to the mutations).
  useEffect(() => {
    if (detail && seededPack.current !== detail.id) {
      seededPack.current = detail.id;
      valuesRef.current = detail.formValues;
      setValues(detail.formValues);
    }
  }, [detail]);

  const [updatePack] = useNativeUpdatePackMutation();
  const [setLabels] = useV2UserProfileSetLabelsMutation();
  const [requestUpload] = useRequestVisualUploadMutation();
  const [upsertLink] = useNativePackUpsertReferenceMutation();
  const [deleteLink] = useNativePackDeleteReferenceMutation();

  const errors: InnovationPackFormErrors = (() => {
    if (!values) return {};
    const out: InnovationPackFormErrors = {};
    if (!values.name.trim()) out.name = t('packForm.nameRequired');
    values.references.forEach((r, i) => {
      if (!r.name.trim()) out[`references.${i}.name`] = t('references.nameRequired');
      if (!r.uri.trim()) out[`references.${i}.uri`] = t('references.uriRequired');
    });
    return out;
  })();

  const onChange = (next: InnovationPackFormValues) => {
    valuesRef.current = next;
    setValues(next);
  };

  const onSubmit = () => {
    const v = valuesRef.current;
    if (!v || !detail || Object.keys(errors).length > 0) return;
    setPendingSubmit(true);
    startSubmitting(() => {
      void (async () => {
        try {
          await updatePack({ variables: { input: toPackUpdate(detail.id, v) } });

          if (JSON.stringify(v.tags) !== JSON.stringify(detail.formValues.tags)) {
            await setLabels({ variables: { entity: detail.id, name: 'tags', values: v.tags } });
          }
          if (v.avatarFile) {
            await uploadNativeAvatar(requestUpload, detail.id, v.avatarFile, v.avatarAltText ?? '');
            onChange({ ...v, avatarFile: undefined });
          }

          const existing = new Map(detail.formValues.references.map(reference => [reference.id, reference]));
          const draft = [...v.references];
          for (const [index, reference] of draft.entries()) {
            const previous = existing.get(reference.id);
            if (previous && JSON.stringify(previous) === JSON.stringify(reference)) continue;
            const uri = reference.uri.trim();
            const title = reference.name.trim();
            const { data: written } = await upsertLink({
              variables: {
                owner: detail.id,
                id: reference.id,
                uri,
                title,
                description: reference.description,
                file: fileIdFromUrl(uri),
              },
            });
            if (!reference.id) {
              const owner = written?.upsertLink;
              const added =
                owner?.__typename === 'InnovationPack'
                  ? owner.links?.find(
                      link => link.role === 'reference' && link.title === title && !existing.has(link.id)
                    )
                  : undefined;
              if (!added) throw new Error('The saved pack reference was not returned');
              draft[index] = {
                id: added.id,
                name: added.title ?? title,
                uri: added.uri,
                description: added.description ?? '',
              };
              existing.set(added.id, draft[index]);
              const current = valuesRef.current;
              if (current) onChange({ ...current, references: [...draft] });
            }
          }
          const remainingIds = new Set(draft.map(reference => reference.id));
          for (const id of existing.keys()) {
            if (id && !remainingIds.has(id)) await deleteLink({ variables: { id } });
          }

          const { data: saved } = await refetch();
          if (saved?.node?.__typename === 'InnovationPack') {
            onChange(mapNativePackToAdmin(saved.node).detail.formValues);
          }
        } catch (cause) {
          report(cause);
        } finally {
          setPendingSubmit(false);
        }
      })();
    });
  };

  // The form always renders — when `values` is still null (initial load), feed an empty buffer.
  const formValues: InnovationPackFormValues = values ?? {
    name: '',
    description: '',
    tags: [],
    avatarFile: undefined,
    references: [],
    listedInStore: false,
    searchVisibility: 'account',
  };

  // Avatar pick → open the crop dialog (config from the avatar visual's server constraints).
  // The cropped result is staged into `value.avatarFile`; the actual upload happens on Save.
  const onAvatarFileSelected = (file: File) => {
    const constraints = data?.config.visualConstraints.find(constraint => constraint.name === 'avatar');
    setPendingAvatarCrop({
      file,
      config: {
        aspectRatio: constraints?.aspectRatio ?? 1,
        minWidth: constraints?.minWidth ?? undefined,
        maxWidth: constraints?.maxWidth ?? undefined,
        minHeight: constraints?.minHeight ?? undefined,
        maxHeight: constraints?.maxHeight ?? undefined,
      },
    });
  };

  const onAvatarCropComplete = (croppedFile: File, altText: string) => {
    onChange({ ...formValues, avatarFile: croppedFile, avatarAltText: altText });
    setPendingAvatarCrop(null);
  };

  const onAvatarCropCancel = () => setPendingAvatarCrop(null);

  // Dirty = the live buffer differs from the last-seeded server snapshot.
  // While loading (`values` null) there's nothing to save, so it's pristine.
  const isDirty = values != null && detail != null && dirtySnapshot(values) !== dirtySnapshot(detail.formValues);

  const form: InnovationPackFormProps = {
    value: formValues,
    errors,
    onChange,
    onSubmit,
    submitting: submitting || pendingSubmit,
    uploading: referenceUploading,
    isDirty,
    providerName: detail?.providerName ?? '',
    avatarUrl: pack?.avatarUrl,
    onAvatarFileSelected,
    onReferenceFileUpload,
    referenceUploadAccept,
    // Pack admin only ever EDITS an existing pack → uploads go to the pack's
    // own bucket (temporaryLocation: false). Spread last so the three upload
    // props land on the form props object consumed by `<InnovationPackForm>`.
    ...descriptionUpload,
    // The canonical avatar URL comes from `pack.avatarUrl`; we read it off the basics
    // mapping (which already strips empty strings) so the form preview stays in sync
    // when the user uploads a new image and the query refetches.
  };

  const loading = resolvingUrl || (Boolean(innovationPackId) && loadingPack);
  const notFound = !loading && Boolean(innovationPackId) && !nativePack;
  const denied = !loading && Boolean(nativePack) && !nativePack?.can.update;
  const deniedRedirectTo = nativePack?.url ? toRouterPath(nativePack.url) : undefined;

  return {
    loading,
    notFound,
    denied,
    deniedRedirectTo,
    innovationPackId,
    pack,
    detail,
    tm,
    form,
    pendingAvatarCrop,
    onAvatarCropComplete,
    onAvatarCropCancel,
  };
}
