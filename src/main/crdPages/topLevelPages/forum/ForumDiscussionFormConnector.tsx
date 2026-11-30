import { ApolloError } from '@apollo/client';
import { Formik, useFormikContext } from 'formik';
import { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { ForumDiscussionCategory } from '@/core/apollo/generated/graphql-schema';
import {
  useForumCreateDiscussionMutation,
  useForumMoveDiscussionMutation,
  useForumUpdateDiscussionMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import useNavigate from '@/core/routing/useNavigate';
import { MARKDOWN_TEXT_LENGTH, SMALL_TEXT_LENGTH } from '@/core/ui/forms/field-length.constants';
import MarkdownValidator from '@/core/ui/forms/MarkdownInput/MarkdownValidator';
import { textLengthValidator } from '@/core/ui/forms/validator/textLengthValidator';
import { MarkdownEditor } from '@/crd/forms/markdown/MarkdownEditor';
import { Input } from '@/crd/primitives/input';
import { Label } from '@/crd/primitives/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/crd/primitives/select';
import { useValidationMessageTranslation } from '@/domain/shared/i18n/ValidationMessageTranslation';
import { useMarkdownEditorIntegration } from '@/main/crdPages/markdown/useMarkdownEditorIntegration';
import type { NativeForumCategory } from '@/main/crdPages/topLevelPages/forum/useNativeForum';

// Mirrors the legacy `DiscussionFormValues` (src/domain/communication/discussion/forms/DiscussionForm.tsx):
// title, category, description — no tags. The CreateDiscussion mutation does
// accept an optional `tags` array, but the MUI form never exposes it, the
// UpdateDiscussion mutation has no `tags` field at all, and discussion reads
// don't surface tags either — so adding tags here would be CRD-only chrome
// without round-trip parity. Removed.
type ForumDiscussionFormValues = {
  title: string;
  category: ForumDiscussionCategory | '';
  description: string;
};

/**
 * State surface the form pushes to its parent (the dialog). The parent uses
 * `submitForm` to drive the footer button, and renders the button in its
 * busy / disabled state based on `submitDisabled` / `busy`.
 */
export type ForumDiscussionFormState = {
  submitForm: () => void;
  submitDisabled: boolean;
  busy: boolean;
};

type ForumDiscussionFormInitiateProps = {
  mode: 'initiate';
  /** The forum's categories as read, mapping the chosen category to the parent of the new post. */
  categories: readonly NativeForumCategory[];
  availableCategories: ForumDiscussionCategory[];
  /** Receives the latest submitForm callable + submit-disabled / busy flags
   *  whenever they change. The parent dialog stores this in local state and
   *  uses it to render its footer button. */
  onStateChange: (state: ForumDiscussionFormState) => void;
  /** Called after the mutation resolves successfully. The parent uses this to
   *  close the dialog; navigation to the new discussion is handled here so
   *  consumers don't need to know the new URL. */
  onCompleted: () => void;
};

type ForumDiscussionFormUpdateProps = {
  mode: 'update';
  categories: readonly NativeForumCategory[];
  discussion: {
    id: string;
    title: string;
    description: string;
    category: ForumDiscussionCategory;
  };
  availableCategories: ForumDiscussionCategory[];
  onStateChange: (state: ForumDiscussionFormState) => void;
  onCompleted: () => void;
};

export type ForumDiscussionFormConnectorProps = ForumDiscussionFormInitiateProps | ForumDiscussionFormUpdateProps;

const validationSchema = yup.object().shape({
  title: textLengthValidator({ maxLength: SMALL_TEXT_LENGTH, required: true }),
  category: yup
    .mixed<ForumDiscussionCategory>()
    .oneOf(Object.values(ForumDiscussionCategory))
    .required('forms.validations.required'),
  description: MarkdownValidator(MARKDOWN_TEXT_LENGTH, { required: true }).trim(),
});

// A text post (server-go cmd/core/post_controls_test.go postControlsBlueprint with content_kind "text"): the
// discussion's title and markdown body are its profile.
const textDiscussionBlueprint = (title: string, description: string) => ({
  v: 1,
  root: 'post',
  nodes: [
    {
      key: 'post',
      parent: null,
      type: 'post',
      data: { content_kind: 'text', settings: {}, response_policy: {} },
      profile: { display_name: title, description },
      attributes: [],
    },
  ],
  choiceSets: [],
  labels: [],
  references: [],
  links: [],
  defaults: [],
  files: [],
  assets: {},
  artifacts: {},
  bindings: { assets: {}, documents: {} },
});

const FORUM_READS = ['NativeForum', 'NativeForumDiscussion'];

export function ForumDiscussionFormConnector(props: ForumDiscussionFormConnectorProps) {
  const navigate = useNavigate();
  const handleError = useApolloErrorHandler();
  // Ambient `platform` StorageConfigContextProvider (ForumShell). Discussion
  // uploads are mode-independent in MUI → temporaryLocation: false for both
  // initiate (create) and update (edit).
  const markdownUpload = useMarkdownEditorIntegration();

  const [createDiscussion, { loading: creating }] = useForumCreateDiscussionMutation({ refetchQueries: FORUM_READS });
  const [updateDiscussion, { loading: updating }] = useForumUpdateDiscussionMutation({ refetchQueries: FORUM_READS });
  const [moveDiscussion, { loading: moving }] = useForumMoveDiscussionMutation({ refetchQueries: FORUM_READS });
  const categoryIdOf = (category: ForumDiscussionCategory) =>
    props.categories.find(entry => entry.category === category)?.id;

  const initialValues: ForumDiscussionFormValues =
    props.mode === 'update'
      ? {
          title: props.discussion.title,
          category: props.discussion.category,
          description: props.discussion.description,
        }
      : { title: '', category: '', description: '' };

  // A refused write keeps the dialog open and shows the server's refusal in its legacy wording.
  const handleSubmit = async (values: ForumDiscussionFormValues): Promise<void> => {
    if (!values.category) return;
    const parent = categoryIdOf(values.category);
    try {
      if (props.mode === 'initiate') {
        if (!parent) return;
        const { data } = await createDiscussion({
          variables: {
            input: { parent, blueprint: textDiscussionBlueprint(values.title, values.description), publish: true },
          },
        });
        props.onCompleted();
        const created = data?.createPost.node;
        const url = created && 'url' in created ? created.url : undefined;
        if (url) navigate(url);
        return;
      }
      const { id } = props.discussion;
      // The category move runs first and the field update only after it succeeds, so a refused move commits nothing
      // (spaces ruling on GATE FAIL 527602abf).
      if (values.category !== props.discussion.category) {
        if (!parent) return;
        await moveDiscussion({ variables: { id, parent } });
      }
      await updateDiscussion({
        variables: { id, about: { displayName: values.title, description: values.description } },
      });
      props.onCompleted();
    } catch (error) {
      if (!(error instanceof ApolloError)) throw error;
      handleError(error);
    }
  };

  return (
    <Formik
      initialValues={initialValues}
      validationSchema={validationSchema}
      enableReinitialize={true}
      onSubmit={handleSubmit}
    >
      <ForumDiscussionFormBody
        editing={props.mode === 'update'}
        availableCategories={props.availableCategories}
        mutationBusy={creating || updating || moving}
        onStateChange={props.onStateChange}
        markdownUpload={markdownUpload}
      />
    </Formik>
  );
}

type FormBodyProps = {
  editing: boolean;
  availableCategories: ForumDiscussionCategory[];
  mutationBusy: boolean;
  onStateChange: (state: ForumDiscussionFormState) => void;
  markdownUpload: ReturnType<typeof useMarkdownEditorIntegration>;
};

function ForumDiscussionFormBody({
  editing,
  availableCategories,
  mutationBusy,
  onStateChange,
  markdownUpload,
}: FormBodyProps) {
  const { t } = useTranslation('crd-forum');
  const { t: tDefault } = useTranslation();
  // The validators return either a plain TranslationKey string or a
  // `{ message, ...payload }` object — passing the latter through `String()`
  // yields "[object Object]". This hook handles both shapes correctly.
  const translateValidationMessage = useValidationMessageTranslation();
  const titleId = useId();
  const categoryId = useId();

  const { values, errors, touched, isValid, dirty, isSubmitting, setFieldValue, setFieldTouched, submitForm } =
    useFormikContext<ForumDiscussionFormValues>();

  // Keep the latest submitForm callable available without forcing the parent
  // to re-key when the function identity changes from one render to the next.
  const submitFormRef = useRef(submitForm);
  submitFormRef.current = submitForm;

  const submitDisabled = !isValid || (!editing && !dirty);
  const busy = isSubmitting || mutationBusy;

  // Push state changes up to the parent dialog whenever they change. A stable
  // submitForm proxy is exposed so the parent doesn't need to re-render on
  // every Formik tick — it can keep the same reference across the dialog's
  // lifetime.
  useEffect(() => {
    onStateChange({
      submitForm: () => {
        void submitFormRef.current();
      },
      submitDisabled,
      busy,
    });
  }, [onStateChange, submitDisabled, busy]);

  // Pass the raw Formik error value (string OR ValidationMessageWithPayload)
  // straight into the hook — it does the i18n + payload interpolation.
  // Cast to `never` because Formik types errors as plain `string`, but our
  // validators actually return `ValidationMessageWithPayload` objects too —
  // the hook discriminates at runtime.
  const titleError = touched.title ? translateValidationMessage(errors.title as never) : undefined;
  const descriptionError = touched.description ? translateValidationMessage(errors.description as never) : undefined;
  const categoryError = touched.category ? translateValidationMessage(errors.category as never) : undefined;

  return (
    <div className="space-y-5">
      {/* Title */}
      <div className="space-y-1.5">
        <Label htmlFor={titleId} className="text-body-emphasis">
          {t('dialog.fields.title')}
        </Label>
        <Input
          id={titleId}
          value={values.title}
          maxLength={SMALL_TEXT_LENGTH}
          onChange={event => setFieldValue('title', event.target.value)}
          onBlur={() => setFieldTouched('title', true)}
          aria-invalid={Boolean(titleError)}
          aria-describedby={titleError ? `${titleId}-error` : undefined}
          disabled={isSubmitting}
        />
        {titleError ? (
          <p id={`${titleId}-error`} className="text-caption text-destructive">
            {titleError}
          </p>
        ) : null}
      </div>

      {/* Category */}
      <div className="space-y-1.5">
        <Label htmlFor={categoryId} className="text-body-emphasis">
          {t('dialog.fields.category')}
        </Label>
        <Select
          value={values.category || undefined}
          onValueChange={value => {
            void setFieldValue('category', value as ForumDiscussionCategory);
          }}
          disabled={isSubmitting}
        >
          <SelectTrigger
            id={categoryId}
            aria-invalid={Boolean(categoryError)}
            aria-describedby={categoryError ? `${categoryId}-error` : undefined}
          >
            <SelectValue placeholder={t('dialog.fields.category')} />
          </SelectTrigger>
          <SelectContent>
            {availableCategories.map(category => (
              <SelectItem key={category} value={category}>
                {tDefault(`common.enums.discussion-category.${category}` as never)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {categoryError ? (
          <p id={`${categoryId}-error`} className="text-caption text-destructive">
            {categoryError}
          </p>
        ) : null}
      </div>

      {/* Body / description. The Label intentionally omits `htmlFor` —
          MarkdownEditor's focusable target is a Tiptap contenteditable inside
          a Suspense boundary, addressed via `placeholder`-as-ariaLabel
          internally rather than via an id we could reference from here. */}
      <div className="space-y-1.5">
        <Label className="text-body-emphasis">{t('dialog.fields.body')}</Label>
        <MarkdownEditor
          value={values.description}
          onChange={next => setFieldValue('description', next)}
          maxLength={MARKDOWN_TEXT_LENGTH}
          disabled={isSubmitting}
          placeholder={t('dialog.fields.body')}
          onImageUpload={markdownUpload.onImageUpload}
          iframeAllowedUrls={markdownUpload.iframeAllowedUrls}
          onError={markdownUpload.onError}
        />
        {descriptionError ? <p className="text-caption text-destructive">{descriptionError}</p> : null}
      </div>
    </div>
  );
}
