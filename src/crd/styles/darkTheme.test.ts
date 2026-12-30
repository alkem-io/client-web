import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

// WCAG contrast of the dark palette, computed from the stylesheet itself: the declared values are resolved
// through var() and color-mix(), and a translucent colour is painted over the surface it sits on.

type Rgb = [number, number, number];
type Colour = { rgb: Rgb; alpha: number };
type Tokens = Record<string, string>;

const readCss = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

const tokensOf = (css: string, selector: string): Tokens => {
  const [, rest] = `\n${css}`.split(`\n${selector} {`);
  if (!rest) throw new Error(`${selector} is not in the stylesheet`);
  const body = rest.slice(0, rest.indexOf('\n}')).replace(/\/\*[\s\S]*?\*\//g, '');
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]));
};

const theme = readCss('src/crd/styles/theme.css');
const DARK: Tokens = {
  ...tokensOf(readCss('node_modules/tailwindcss/theme.css'), '@theme default'),
  ...tokensOf(theme, ':root'),
  ...tokensOf(theme, '.dark'),
};
const KEEP_DARK: Tokens = { ...DARK, ...tokensOf(theme, '.dark .keep-dark') };

const oklchToRgb = (lightness: number, chroma: number, hue: number): Rgb => {
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const encode = (value: number) => {
    const linear = Math.min(1, Math.max(0, value));
    return 255 * (linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055);
  };
  return [
    encode(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    encode(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    encode(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
};

const colour = (value: string, tokens: Tokens): Colour => {
  const token = value.match(/^var\((--[\w-]+)\)$/);
  if (token) return colour(tokens[token[1]] ?? `undefined token ${token[1]}`, tokens);
  // Mixing with transparent keeps the colour and scales its alpha.
  const mix = value.match(/^color-mix\(in \w+, (.+) ([\d.]+)%, transparent\)$/);
  if (mix) {
    const { rgb, alpha } = colour(mix[1], tokens);
    return { rgb, alpha: alpha * (Number(mix[2]) / 100) };
  }
  const rgba = value.match(/^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/);
  if (rgba) return { rgb: [Number(rgba[1]), Number(rgba[2]), Number(rgba[3])], alpha: Number(rgba[4]) };
  const oklch = value.match(/^oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)$/);
  if (oklch) return { rgb: oklchToRgb(Number(oklch[1]) / 100, Number(oklch[2]), Number(oklch[3])), alpha: 1 };
  throw new Error(`Cannot read the colour ${value}`);
};

/** What is seen when the layers are painted one over the other; the first one is the opaque ground. */
const paint = (layers: string[], tokens: Tokens): Rgb =>
  layers.reduce<Rgb>(
    (below, layer) => {
      const { rgb, alpha } = colour(layer, tokens);
      return rgb.map((channel, i) => channel * alpha + below[i] * (1 - alpha)) as Rgb;
    },
    [0, 0, 0]
  );

const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map(channel => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Contrast of a colour against the surface it is painted on. */
const contrast = (text: string, surface: string[], tokens = DARK) => {
  const [low, high] = [paint([...surface, text], tokens), paint(surface, tokens)].map(luminance).sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

const token = (name: string) => `var(--${name})`;
const fade = (name: string, percent: number) => `color-mix(in oklab, var(--${name}) ${percent}%, transparent)`;

const GROUNDS = ['background', 'card'];

describe('dark palette', () => {
  test('the maths agrees with WCAG and with a known Tailwind colour', () => {
    expect(contrast('rgba(0, 0, 0, 1)', ['rgba(255, 255, 255, 1)'])).toBeCloseTo(21);
    // amber-500 is #fe9a00
    expect(paint(['var(--color-amber-500)'], DARK).map(Math.round)).toEqual([254, 154, 0]);
  });

  test.each(
    ['background', 'card', 'popover', 'muted'].flatMap(surface => [
      ['foreground', surface],
      ['muted-foreground', surface],
    ])
  )('%s is readable on %s', (text, surface) => {
    expect(contrast(token(text), [token(surface)])).toBeGreaterThanOrEqual(4.5);
  });

  test.each(
    ['primary', 'destructive', 'success', 'warning', 'info'].flatMap(text => GROUNDS.map(ground => [text, ground]))
  )('%s is readable as text on %s', (text, ground) => {
    expect(contrast(token(text), [token(ground)])).toBeGreaterThanOrEqual(4.5);
  });

  test.each(['primary', 'secondary', 'accent', 'destructive', 'success', 'warning', 'info'])(
    '%s carries its own foreground',
    name => {
      expect(contrast(token(`${name}-foreground`), [token(name)])).toBeGreaterThanOrEqual(4.5);
    }
  );

  test.each(GROUNDS)('white is readable on a destructive button on %s', ground => {
    // The button and the badge draw their dark background at 60%.
    expect(contrast('rgba(255, 255, 255, 1)', [token(ground), fade('destructive', 60)])).toBeGreaterThanOrEqual(4.5);
  });

  test('a destructive menu item is readable while focused', () => {
    // Drawn as `text-destructive` on `focus:bg-destructive/10` over the menu.
    expect(contrast(token('destructive'), [token('popover'), fade('destructive', 10)])).toBeGreaterThanOrEqual(4.5);
  });

  test('icons are readable on the header pill over a white banner', () => {
    // The pill is `dark:bg-background/95` over the banner picture.
    expect(
      contrast(token('muted-foreground'), ['rgba(255, 255, 255, 1)', fade('background', 95)])
    ).toBeGreaterThanOrEqual(4.5);
  });

  test.each(GROUNDS)('the focus ring stands out on %s', ground => {
    // Drawn as `ring-ring/50`.
    expect(contrast(fade('ring', 50), [token(ground)])).toBeGreaterThanOrEqual(3);
  });

  test('a border is visible on a muted surface', () => {
    expect(contrast(token('border'), [token('muted')])).toBeGreaterThan(1.2);
  });

  test('initials are readable on the virtual contributor colour', () => {
    expect(contrast(token('primary-foreground'), [token('chart-2')])).toBeGreaterThanOrEqual(4.5);
  });

  test('white text is readable on a panel that stays dark', () => {
    // The quietest text on these panels is at 60%.
    expect(contrast(fade('primary-foreground', 60), [token('primary')], KEEP_DARK)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('Tailwind colour steps in dark', () => {
  // The steps the code uses without a `dark:` partner: text, and the tints of the same hue it sits on.
  const STEPS: [hue: string, text: number[], tints: number[]][] = [
    ['amber', [600, 700, 800], [50, 100]],
    ['blue', [600, 800], [50, 100]],
    ['emerald', [600, 700], [100]],
    ['gray', [800], [50]],
    ['green', [600, 700], []],
    ['indigo', [600], [100]],
    ['orange', [600], [100]],
    ['purple', [600], [100]],
    ['red', [600], []],
    ['rose', [600], [100]],
    ['slate', [600], [100]],
    ['teal', [600], [100]],
  ];

  test.each(STEPS)('%s text is readable on the page, on a card and on its own tints', (hue, texts, tints) => {
    for (const ground of GROUNDS) {
      const surfaces = [[token(ground)], ...tints.map(tint => [token(ground), token(`color-${hue}-${tint}`)])];
      for (const text of texts) {
        for (const surface of surfaces) {
          expect(contrast(token(`color-${hue}-${text}`), surface), `${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });
});
