import type { TemplateContent, TemplateFormValues } from '@/crd/components/templates/types';

/**
 * Render-ready `TemplateContent` → editable `TemplateFormValues` (used by Duplicate and "save X as a
 * template"). Returns `null` for `space` (the captured-structure preview doesn't carry the source
 * `contentSpace.id`, which the create-from-content-space mutation needs — caller must supply it) and
 * `callout` (needs the callout-form value shape — T025). `name`/`description`/`tags` come from the caller.
 */
export function templateContentToFormValues(
  content: TemplateContent,
  name: string,
  description = '',
  tags: string[] = []
): TemplateFormValues | null {
  const common = { name, description, tags };
  switch (content.type) {
    case 'post':
      return { ...common, type: 'post', defaultDescription: content.defaultDescription };
    case 'whiteboard':
      return {
        ...common,
        type: 'whiteboard',
        sourceWhiteboardId: content.sourceWhiteboardId,
      };
    case 'communityGuidelines':
      return {
        ...common,
        type: 'communityGuidelines',
        title: content.title,
        guidelinesMarkdown: content.guidelinesMarkdown,
        references: content.references,
      };
    case 'classification':
      return {
        ...common,
        type: 'classification',
        cardinality: content.cardinality,
        // The form's id field is the author's key, which the server matches stored values on. A value stored
        // without a key is matched on its own id, so that is the fallback.
        values: content.values.map(value => ({ id: value.key ?? value.id, label: value.label })),
      };
    case 'space':
    case 'callout':
      return null;
  }
}
