import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { MessageHtml } from './MessageHtml';

const ANN = '@0b6f2c1e-5d0e-4c58-9d55-0d5f6f1f6a11:alkem.io';
const pill = `<a href="https://matrix.to/#/${ANN}">Ann then</a>`;

describe('MessageHtml mentions', () => {
  test('an anchor to a declared, resolved person is a chip with the current name and profile', () => {
    render(<MessageHtml html={`hi ${pill}!`} mentions={{ [ANN]: { name: 'Ann Now', href: '/user/ann' } }} />);

    const chip = screen.getByRole('link', { name: '@Ann Now' });
    expect(chip).toHaveAttribute('href', '/user/ann');
    expect(screen.queryByText('Ann then')).not.toBeInTheDocument();
  });

  test('a percent-encoded address is the same person', () => {
    const encoded = `<a href="https://matrix.to/#/${encodeURIComponent(ANN)}">Ann then</a>`;
    render(<MessageHtml html={encoded} mentions={{ [ANN]: { name: 'Ann Now', href: '/user/ann' } }} />);

    expect(screen.getByRole('link', { name: '@Ann Now' })).toHaveAttribute('href', '/user/ann');
  });

  test('the same anchor for a person the message does not declare is an ordinary link', () => {
    render(<MessageHtml html={`hi ${pill}!`} mentions={{}} />);

    expect(screen.getByRole('link', { name: 'Ann then' })).toHaveAttribute('href', `https://matrix.to/#/${ANN}`);
    expect(screen.queryByText(/@Ann/)).not.toBeInTheDocument();
  });

  test('a declared person who is not resolved shows as the plain @name the message was written with', () => {
    const { container } = render(<MessageHtml html={`hi ${pill}!`} mentions={{ [ANN]: undefined }} />);

    expect(container).toHaveTextContent('hi @Ann then!');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  test('a link to a room is never a person', () => {
    const room = '<a href="https://matrix.to/#/!room:alkem.io">the room</a>';
    render(<MessageHtml html={room} mentions={{ '!room:alkem.io': { name: 'Nobody' } }} />);

    expect(screen.getByRole('link', { name: 'the room' })).toBeInTheDocument();
  });

  test('as text, a mention and a link are not links', () => {
    const { container } = render(
      <MessageHtml
        html={`${pill} see <a href="https://x.test/docs">docs</a>`}
        mentions={{ [ANN]: { name: 'Ann Now', href: '/user/ann' } }}
        linksAsText={true}
      />
    );

    expect(container).toHaveTextContent('@Ann Now see docs');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  test('a web link opens in a new tab when the host asks for it', () => {
    render(<MessageHtml html={'<a href="https://x.test/docs">docs</a>'} newTabLinks="all" />);

    expect(screen.getByRole('link', { name: 'docs' })).toHaveAttribute('target', '_blank');
  });
});

describe('MessageHtml sanitising', () => {
  test('nothing that runs, loads or styles survives', () => {
    const hostile = [
      '<script>alert(1)</script>',
      '<style>p{display:none}</style>',
      '<iframe src="https://x.test"></iframe>',
      '<img src="https://x.test/p.png" onerror="alert(1)">',
      '<p style="position:fixed" onclick="alert(1)" class="fixed" id="root">styled</p>',
      '<a href="javascript:alert(1)" onclick="alert(1)" style="color:red" target="_top">click</a>',
      '<a href="data:text/html,x">data</a>',
      '<mx-reply><blockquote>quoted parent</blockquote></mx-reply>',
      '<form action="https://x.test"><input name="q"><button>go</button></form>',
    ].join('');
    const { container } = render(<MessageHtml html={hostile} />);

    expect(container.querySelector('script, style, iframe, img, form, input, button, mx-reply')).toBeNull();
    expect(container.innerHTML).not.toMatch(/style=|onerror|onclick|javascript:|data:|alert|display:none|id="root"/);
    expect(container.querySelector('p')?.className).toBe('');
    expect(container).not.toHaveTextContent('quoted parent');
    expect(container).toHaveTextContent('styled');
    for (const anchor of container.querySelectorAll('a')) {
      expect(anchor).not.toHaveAttribute('href');
      expect(anchor).not.toHaveAttribute('target');
    }
  });

  test('formatting, lists, quotes, code and web links survive', () => {
    const html =
      '<p><strong>bold</strong> <em>em</em> <code>code</code> <del>gone</del><br>next</p>' +
      '<pre><code>block</code></pre><ul><li>one</li></ul><ol><li>two</li></ol>' +
      '<blockquote>quote</blockquote><a href="https://x.test/docs">docs</a> <a href="mailto:a@x.test">mail</a>';
    const { container } = render(<MessageHtml html={html} />);

    for (const tag of ['strong', 'em', 'code', 'del', 'br', 'pre', 'ul', 'ol', 'li', 'blockquote']) {
      expect(container.querySelector(tag), tag).not.toBeNull();
    }
    expect(screen.getByRole('link', { name: 'docs' })).toHaveAttribute('href', 'https://x.test/docs');
    expect(screen.getByRole('link', { name: 'mail' })).toHaveAttribute('href', 'mailto:a@x.test');
  });

  test('text that looks like markdown is shown as written', () => {
    const { container } = render(<MessageHtml html={'*not em* and # not a heading\n\n    not code'} />);

    expect(container.querySelector('em, h1, pre, code')).toBeNull();
    expect(container).toHaveTextContent('*not em* and # not a heading not code');
  });
});
