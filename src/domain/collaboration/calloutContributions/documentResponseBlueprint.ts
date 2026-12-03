import type { CalloutCreateResponseMutation, DocType } from '@/core/apollo/generated-v2/graphql-schema';

/** A response post's createPost blueprint, with every top-level envelope key the server requires (server-go schema.sql authz_plan_copy). */
const responseBlueprint = (nodes: object[], links: object[] = []) => ({
  v: 1,
  root: 'p',
  nodes,
  choiceSets: [],
  labels: [],
  references: [],
  links,
  defaults: [],
  files: [],
  assets: {},
  artifacts: {},
  bindings: { assets: {}, documents: {} },
});

/**
 * The createPost blueprint of a document response: the response post and its content document, both named. A new
 * document starts empty: a yjs document cannot be created with content (internal/app/document_create.go:326), and the
 * server writes an office document's blank placeholder itself. An imported document is a draft the post adopts.
 */
export const documentResponseBlueprint = (displayName: string, document: DocType | { adopt: string }) => {
  const profile = { display_name: displayName };
  const post = { key: 'p', parent: null, type: 'post', profile, data: { content_kind: 'document' }, attributes: [] };
  if (typeof document === 'object') {
    return responseBlueprint([
      post,
      { key: 'd', parent: 'p', type: 'document', role: 'CONTENT', adopt: document.adopt },
    ]);
  }
  const engine = document.startsWith('OFFICE_') ? 'wopi' : 'yjs';
  const data = { doc_type: document.toLowerCase(), engine, role: 'content', has_content: false };
  return responseBlueprint([post, { key: 'd', parent: 'p', type: 'document', profile, data, attributes: [] }]);
};

/** A link response (legacy createLinkOnCallout): the post and its one link, the link role named (core.link_role item). */
export const linkResponseBlueprint = (link: { uri: string; title: string; description?: string }) =>
  responseBlueprint(
    [
      {
        key: 'p',
        parent: null,
        type: 'post',
        profile: { display_name: link.title },
        data: { content_kind: 'link' },
        attributes: [],
      },
    ],
    [{ owner: 'p', role: 'item', uri: link.uri, title: link.title, description: link.description }]
  );

/** The content document of the response createPost created. */
export const createdResponseDocument = (data: CalloutCreateResponseMutation | null | undefined) => {
  const content = data && 'content' in data.createPost.node ? data.createPost.node.content : undefined;
  return content && 'document' in content ? content.document : undefined;
};
