import type { ApolloQueryResult } from '@apollo/client';
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useNativeUpdatePackMutation,
  useRequestVisualUploadMutation,
  useV2UserProfileSetLabelsMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type {
  NativeHubByIdQuery,
  NativeHubDetailsFragment,
  UpdateAboutInput,
} from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import type { ImageCropConfig } from '@/crd/components/common/ImageCropDialog';
import { HUB_BANNER_ASPECT_RATIO } from '@/crd/components/innovationHub/InnovationHubBanner';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { useVisualConstraints } from '@/domain/common/visual/v2/useVisualConstraints';
import { uploadNativeFile } from '@/main/crdPages/utils/uploadNativeFile';
import type { HubAboutSectionKey, HubAboutSectionSaveStatus } from '../CrdInnovationHubSettingsPage.types';
import { type HubAboutFormValues, mapInnovationHubToAboutValues } from '../dataMappers/mapInnovationHubToAboutValues';
import {
  type HubAboutErrorKey,
  validateDescription,
  validateDisplayName,
  validateSubdomain,
  validateTagline,
  validateTags,
} from './hubAboutValidators';

const SAVED_FLASH_MS = 1800;

/**
 * In-flight banner crop. The user picked a file and the cropper is open;
 * `onBannerCropComplete` will fire the actual upload once they confirm.
 * Mirrors `PendingCrop` in `useAboutTabData` (Space Settings) — same pattern.
 */
export type PendingBannerCrop = {
  file: File;
  config: ImageCropConfig;
};

type HubAboutTabState = {
  values: HubAboutFormValues;
  dirty: Partial<Record<HubAboutSectionKey, boolean>>;
  saveStatus: Partial<Record<HubAboutSectionKey, HubAboutSectionSaveStatus>>;
  errors: Partial<Record<HubAboutSectionKey, string>>;
  onChange: (patch: Partial<HubAboutFormValues>) => void;
  onSaveSection: (key: HubAboutSectionKey) => void;
  /** Picks a file and opens the crop dialog. The upload does NOT fire until crop is confirmed. */
  onBannerFileSelected: (file: File) => void;
  /** Pending crop state — drives the `<ImageCropDialog>` open state at the page level. */
  pendingBannerCrop: PendingBannerCrop | null;
  /** Crop confirmed — uploads the (already-resized) file and applies alt text. */
  onBannerCropComplete: (data: { file: File; altText: string }) => void;
  /** Crop cancelled — clears `pendingBannerCrop` without uploading. */
  onBannerCropCancel: () => void;
  bannerUploading: boolean;
};

const validateSection = (key: HubAboutSectionKey, values: HubAboutFormValues): HubAboutErrorKey | undefined => {
  switch (key) {
    case 'subdomain':
      return validateSubdomain(values.subdomain);
    case 'name':
      return validateDisplayName(values.name);
    case 'tagline':
      return validateTagline(values.tagline);
    case 'description':
      return validateDescription(values.description);
    case 'tags':
      return validateTags(values.tags);
    case 'banner':
      return undefined;
  }
};

const buildAboutInput = (key: HubAboutSectionKey, values: HubAboutFormValues): UpdateAboutInput | undefined => {
  switch (key) {
    case 'name':
      return { displayName: values.name.trim() };
    case 'tagline':
      return { tagline: values.tagline };
    case 'description':
      return { description: values.description };
  }
};

export const useHubAboutTabData = (
  hub: NativeHubDetailsFragment | undefined,
  refetch: () => Promise<ApolloQueryResult<NativeHubByIdQuery>>
): HubAboutTabState => {
  const { t } = useTranslation('crd-innovationHub');
  const serverErrorMessage = useServerErrorMessage();

  const saved: HubAboutFormValues | null = hub ? mapInnovationHubToAboutValues(hub) : null;

  const [values, setValues] = useState<HubAboutFormValues | null>(null);
  const valuesRef = useRef<HubAboutFormValues | null>(null);
  const initializedHubIdRef = useRef<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<Partial<Record<HubAboutSectionKey, HubAboutSectionSaveStatus>>>({});
  const [errors, setErrors] = useState<Partial<Record<HubAboutSectionKey, string>>>({});
  const savedFlashTimers = useRef<Partial<Record<HubAboutSectionKey, ReturnType<typeof setTimeout>>>>({});
  const [, startTransition] = useTransition();

  // Save and upload failures show inline on their section.
  const [updateCatalogue] = useNativeUpdatePackMutation({ context: OWN_ERROR_HANDLING });
  const [setLabels] = useV2UserProfileSetLabelsMutation({ context: OWN_ERROR_HANDLING });
  const [requestUpload] = useRequestVisualUploadMutation({ context: OWN_ERROR_HANDLING });
  const [bannerUploading, setBannerUploading] = useState(false);
  const { constraintsFor } = useVisualConstraints({ skip: !hub });
  const banner = constraintsFor('banner');

  const [pendingBannerCrop, setPendingBannerCrop] = useState<PendingBannerCrop | null>(null);

  // Seed local state when the query first resolves AND re-seed if the underlying
  // hub identity changes (e.g. the same component instance now points at a
  // different hub after a route change). Without the identity reset, the prior
  // hub's edits, errors, and pending crop would leak into the new one.
  useEffect(() => {
    if (!hub) return;
    if (initializedHubIdRef.current === hub.id) return;
    const next = mapInnovationHubToAboutValues(hub);
    initializedHubIdRef.current = hub.id;
    valuesRef.current = next;
    setValues(next);
    setSaveStatus({});
    setErrors({});
    setPendingBannerCrop(null);
    for (const timer of Object.values(savedFlashTimers.current)) {
      if (timer) clearTimeout(timer);
    }
    savedFlashTimers.current = {};
  }, [hub]);

  useEffect(() => {
    return () => {
      for (const timer of Object.values(savedFlashTimers.current)) {
        if (timer) clearTimeout(timer);
      }
    };
  }, []);

  const dirty: Partial<Record<HubAboutSectionKey, boolean>> = (() => {
    if (!values || !saved) return {};
    return {
      // subdomain is read-only — never dirty
      subdomain: false,
      name: values.name !== saved.name,
      tagline: values.tagline !== saved.tagline,
      description: values.description !== saved.description,
      tags: JSON.stringify(values.tags) !== JSON.stringify(saved.tags),
      banner: false,
    };
  })();

  const onChange = useCallback((patch: Partial<HubAboutFormValues>) => {
    setValues(prev => {
      const base = prev ?? valuesRef.current;
      if (!base) return prev;
      const next = { ...base, ...patch };
      valuesRef.current = next;
      return next;
    });
    // Clear any previous validation error for fields the user just edited.
    setErrors(prev => {
      const next = { ...prev };
      for (const key of Object.keys(patch) as (keyof HubAboutFormValues)[]) {
        if (key === 'subdomain' || key === 'name' || key === 'tagline' || key === 'description' || key === 'tags') {
          delete next[key];
        }
      }
      return next;
    });
  }, []);

  const onSaveSection = useCallback(
    (key: HubAboutSectionKey) => {
      const current = valuesRef.current;
      if (!hub || !current) return;

      const errorKey = validateSection(key, current);
      if (errorKey) {
        setErrors(prev => ({ ...prev, [key]: t(errorKey) }));
        return;
      }

      const about = buildAboutInput(key, current);
      if (!about && key !== 'tags') return;

      setErrors(prev => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setSaveStatus(prev => ({ ...prev, [key]: 'saving' }));

      const saved = about
        ? updateCatalogue({ variables: { input: { id: hub.id, about } } }).then(
            result => result.data?.updateCatalogue.id
          )
        : setLabels({ variables: { entity: hub.id, name: 'tags', values: current.tags } }).then(
            result => result.data?.setLabels.id
          );
      void saved
        .then(id => {
          if (id) {
            void refetch().catch(() => undefined);
            startTransition(() => {
              setSaveStatus(prev => ({ ...prev, [key]: 'saved' }));
              const previousTimer = savedFlashTimers.current[key];
              if (previousTimer) clearTimeout(previousTimer);
              savedFlashTimers.current[key] = setTimeout(() => {
                setSaveStatus(prev => ({ ...prev, [key]: 'idle' }));
              }, SAVED_FLASH_MS);
            });
          } else {
            setSaveStatus(prev => ({ ...prev, [key]: 'idle' }));
            setErrors(prev => ({ ...prev, [key]: t('settings.about.save.errorPrefix') }));
          }
        })
        .catch((err: unknown) => {
          setSaveStatus(prev => ({ ...prev, [key]: 'idle' }));
          setErrors(prev => ({ ...prev, [key]: serverErrorMessage(err, t('settings.about.save.errorPrefix')) }));
        });
    },
    [hub, updateCatalogue, setLabels, refetch, t, serverErrorMessage]
  );

  // ────────────────── Banner crop + upload ──────────────────

  const onBannerFileSelected = useCallback(
    (file: File) => {
      if (!hub) return;
      setErrors(prev => {
        const next = { ...prev };
        delete next.banner;
        return next;
      });
      setPendingBannerCrop({
        file,
        config: {
          aspectRatio: HUB_BANNER_ASPECT_RATIO,
          minWidth: banner?.minWidth,
          maxWidth: banner?.maxWidth,
          minHeight: banner?.minHeight,
          maxHeight: banner?.maxHeight,
        },
      });
    },
    [hub, banner]
  );

  const onBannerCropComplete = useCallback(
    ({ file, altText }: { file: File; altText: string }) => {
      setPendingBannerCrop(null);
      if (!hub) return;
      setBannerUploading(true);
      void uploadNativeFile(requestUpload, { owner: hub.id, destination: 'banner', alt: altText || undefined }, file)
        .then(refetch)
        .then(({ data }) => {
          if (data.node?.__typename !== 'InnovationHub') return;
          const bannerImageUrl = aboutImage(data.node.about, 'banner')?.uri;
          setValues(prev => {
            const base = prev ?? valuesRef.current;
            if (!base) return prev;
            const next: HubAboutFormValues = { ...base, bannerImageUrl };
            valuesRef.current = next;
            return next;
          });
        })
        .catch((err: unknown) => {
          setErrors(prev => ({
            ...prev,
            banner: serverErrorMessage(err, t('settings.about.banner.errors.uploadFailed')),
          }));
        })
        .finally(() => setBannerUploading(false));
    },
    [hub, requestUpload, refetch, t, serverErrorMessage]
  );

  const onBannerCropCancel = useCallback(() => setPendingBannerCrop(null), []);

  return {
    values: values ??
      saved ?? {
        subdomain: '',
        name: '',
        tagline: '',
        description: '',
        tags: [],
        bannerImageUrl: undefined,
      },
    dirty,
    saveStatus,
    errors,
    onChange,
    onSaveSection,
    onBannerFileSelected,
    pendingBannerCrop,
    onBannerCropComplete,
    onBannerCropCancel,
    bannerUploading,
  };
};
