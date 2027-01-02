import type { Schema } from 'hast-util-sanitize';
import type { Root } from 'mdast';
import { type ComponentPropsWithoutRef, createContext, useContext } from 'react';
import Markdown, { type Components } from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import type { Plugin } from 'unified';
import { MentionChip } from '@/crd/components/comment/MentionChip';
import { cn } from '@/crd/lib/utils';
import { type NewTabLinks, opensInNewTab, showsAsText } from './MarkdownContent';

/**
 * What a message written by any Matrix client may hold: text formatting, lists, quotes, code,
 * tables and links. Nothing that loads from another host, styles the page or runs: no image,
 * no frame, no `style`, no event attribute; a link goes to a web or mail address only.
 */
const MESSAGE_SCHEMA: Schema = {
  tagNames: [
    'p',
    'br',
    'hr',
    'strong',
    'b',
    'em',
    'i',
    'u',
    's',
    'del',
    'code',
    'pre',
    'blockquote',
    'ul',
    'ol',
    'li',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'table',
    'thead',
    'tbody',
    'tr',
    'th',
    'td',
    'a',
  ],
  attributes: { a: ['href'] },
  protocols: { href: ['http', 'https', 'mailto'] },
  // Dropped with what is inside them. The reply fallback quotes the parent, which is shown from the relation.
  strip: ['script', 'style', 'mx-reply'],
};

/**
 * The people a message declares it mentions, by Matrix user id. A declared id whose actor is
 * not resolved is present with no value.
 */
export type MessageMentions = Record<string, { name: string; href?: string } | undefined>;

type MessageHtmlProps = {
  /** The message as HTML, as its writer's client sent it. Sanitised here. */
  html: string;
  /** Only an anchor to one of these people is shown as a mention. */
  mentions?: MessageMentions;
  /** Which web links open in a new tab. Off by default. */
  newTabLinks?: NewTabLinks;
  /** Show links and mentions as text and a line break as a space, for a message quoted on one line inside a control. */
  linksAsText?: boolean;
  className?: string;
};

type LinkContext = Pick<MessageHtmlProps, 'mentions' | 'newTabLinks' | 'linksAsText'>;
const LinkContext = createContext<LinkContext>({});

// The whole source is the HTML: no part of it is read as markdown.
const htmlOnly: Plugin<[], Root> = () => (tree, file) => {
  tree.children = [{ type: 'html', value: String(file.value) }];
};

const MATRIX_USER_LINK = /^https:\/\/matrix\.to\/#\/([^/?]+)/;

/** The Matrix user id a `matrix.to` address points at, if it is one. */
const matrixUserIdOf = (href: string | undefined): string | undefined => {
  const encoded = href?.match(MATRIX_USER_LINK)?.[1];
  if (!encoded) return undefined;
  try {
    const id = decodeURIComponent(encoded);
    return id.startsWith('@') ? id : undefined;
  } catch {
    return undefined;
  }
};

// `node` is the hast node react-markdown passes alongside DOM props; it never reaches the DOM.
function Anchor({ node: _node, href, children }: ComponentPropsWithoutRef<'a'> & { node?: unknown }) {
  const { mentions, newTabLinks, linksAsText } = useContext(LinkContext);
  const opensNewTab = (address: string | undefined) => Boolean(newTabLinks && opensInNewTab(address, newTabLinks));
  const asText = (address: string | undefined) =>
    linksAsText || Boolean(newTabLinks && showsAsText(address, newTabLinks));
  const userId = matrixUserIdOf(href);
  if (userId && mentions && Object.hasOwn(mentions, userId)) {
    const actor = mentions[userId];
    // An actor that no longer resolves keeps the name the message was written with, which some clients write with its `@`.
    if (!actor) return typeof children === 'string' && children.startsWith('@') ? children : <>@{children}</>;
    return (
      <MentionChip
        name={actor.name}
        href={asText(actor.href) ? undefined : actor.href}
        newTab={opensNewTab(actor.href)}
      />
    );
  }
  if (asText(href)) return <span>{children}</span>;
  const newTab = opensNewTab(href);
  return (
    <a href={href} {...(newTab && { target: '_blank', rel: 'noopener noreferrer' })}>
      {children}
    </a>
  );
}

// On one line a break hides, and the words either side of it would run together.
function Break() {
  return useContext(LinkContext).linksAsText ? ' ' : <br />;
}

// Built once: react-markdown uses these as component types, so a new function on each render
// would remount every link.
const COMPONENTS: Components = { a: Anchor, br: Break };

/**
 * Renders the HTML form of a chat message or comment (`formatted_body`) through a narrow
 * sanitising schema, and shows an anchor to a declared, mentioned person as a mention chip.
 */
export function MessageHtml({ html, mentions, newTabLinks, linksAsText, className }: MessageHtmlProps) {
  return (
    <div
      className={cn(
        'max-w-none break-words text-body text-foreground',
        '[&_p]:mb-1 [&_p:last-child]:mb-0',
        '[&_a]:text-primary [&_a]:no-underline hover:[&_a]:underline [&_a]:rounded-sm [&_a]:focus-visible:outline-none [&_a]:focus-visible:ring-2 [&_a]:focus-visible:ring-ring',
        '[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-1',
        '[&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-1',
        '[&_code]:bg-muted [&_code]:rounded [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-caption',
        '[&_pre]:bg-muted [&_pre]:rounded-lg [&_pre]:p-3 [&_pre]:mb-1 [&_pre]:overflow-x-auto',
        '[&_pre_code]:bg-transparent [&_pre_code]:p-0',
        '[&_strong]:font-semibold [&_b]:font-semibold',
        '[&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:mb-1',
        '[&_h1]:text-section-title [&_h2]:text-subsection-title [&_h3]:text-card-title [&_h4]:text-card-title',
        '[&_table]:w-full [&_table]:border-collapse [&_table]:mb-1',
        '[&_th]:border [&_th]:border-border [&_th]:p-2 [&_th]:text-left [&_th]:font-semibold',
        '[&_td]:border [&_td]:border-border [&_td]:p-2',
        '[&_hr]:border-border [&_hr]:my-2',
        className
      )}
    >
      <LinkContext.Provider value={{ mentions, newTabLinks, linksAsText }}>
        <Markdown
          remarkPlugins={[htmlOnly]}
          rehypePlugins={[rehypeRaw, [rehypeSanitize, MESSAGE_SCHEMA]]}
          components={COMPONENTS}
        >
          {html}
        </Markdown>
      </LinkContext.Provider>
    </div>
  );
}
