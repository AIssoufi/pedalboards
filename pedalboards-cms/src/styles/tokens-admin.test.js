// Dependencies
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Utils
import { computeContrast } from '../test-utils/contrast';
import { compileStylesheet } from '../test-utils/stylesheet';

// Paths rather than URLs, which jsdom would resolve against the address of its page
const SOURCE_FOLDER = join(import.meta.dirname, '..');
const SITE_TOKENS_PATH = '../../pedalboards-frontend/src/styles/tokens.css';
const ADMIN_TOKENS_PATH = 'styles/tokens-admin.css';

const DARK = 'dark';
const LIGHT = 'light';
// Contrast of a text (WCAG 2.2, 1.4.3) and of an icon (1.4.11)
const MIN_TEXT_CONTRAST = 4.5;
const MIN_ICON_CONTRAST = 3;

// The two buttons drawn in the color of danger, with the selector of each as Sass writes it, without
// quotes around the value of the attribute
const RED_BUTTONS = [
  {
    name: 'the confirm dialog',
    path: 'components/confirm-dialog/style.scss',
    selector: '.confirm-dialog-actions .confirm-dialog-confirm[data-tone=danger]'
  },
  {
    name: 'the form that rejects a proposal',
    path: 'pages/review-proposal/decision-form/style.scss',
    selector: '.decision-form-submit[data-tone=danger]'
  }
];
const RED_BUTTON_LOOKS = [
  {
    theme: DARK, state: 'at rest', suffix: '', color: '#1A0A08', background: '#FF6B5E'
  },
  {
    theme: DARK,
    state: 'under the mouse',
    suffix: ':hover',
    color: '#1A0A08',
    background: '#FF6B5E',
    filter: 'brightness(1.1)'
  },
  {
    theme: LIGHT, state: 'at rest', suffix: '', color: '#FFFFFF', background: '#D93A2B'
  },
  {
    theme: LIGHT,
    state: 'under the mouse',
    suffix: ':hover',
    color: '#FFFFFF',
    background: '#C83528',
    filter: 'none'
  }
];
const RED_BUTTON_CASES = RED_BUTTONS.flatMap(
  button => RED_BUTTON_LOOKS.map(look => ({ ...button, ...look }))
);

const GHOST_PEDAL_PATH = '../../pedalboards-frontend/src/components/ghost-pedal/style.scss';
// The darkest shade of the inner shadow of the pedal behind the name at its foot, measured in a
// browser
const GHOST_PEDAL_FOOT_SHADE = 'rgba(0, 0, 0, 0.18)';

const readSource = path => readFileSync(join(SOURCE_FOLDER, path), 'utf8');

/**
 * Reads the declarations of the first rule of a stylesheet that has exactly this selector.
 *
 * @param {object} params
 * @param {string} params.css - Text of the stylesheet, without nested rules.
 * @param {string} params.selector - Selector of the rule, or one of its list.
 * @returns {Record<string, string>} The value of each property, empty without such a rule.
 */
const readDeclarations = ({ css, selector }) => {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g);
  const [, , body = ''] = Array.from(rules).find(([, selectors]) => (
    selectors.split(',').some(candidate => candidate.trim() === selector)
  )) ?? [];

  return Object.fromEntries(
    Array.from(body.matchAll(/([\w-]+):\s*([^;]+);/g), ([, name, value]) => [name, value.trim()])
  );
};

/**
 * Reads the tokens that the admin shows in a theme, those of the light theme over the dark ones.
 *
 * @param {string} theme - `dark` or `light`.
 * @returns {Record<string, string>} The value of each token.
 */
const readTokens = theme => {
  const tokenFiles = [SITE_TOKENS_PATH, ADMIN_TOKENS_PATH].map(readSource);

  return Object.assign({}, ...[DARK, theme].flatMap(name => (
    tokenFiles.map(css => readDeclarations({ css, selector: `[data-theme='${name}']` }))
  )));
};

const TOKENS = { [DARK]: readTokens(DARK), [LIGHT]: readTokens(LIGHT) };

/**
 * Replaces the value of a property that reads a token with the value of the token.
 *
 * @param {object} params
 * @param {string} [params.value] - Such as `var(--pb-danger)`.
 * @param {string} params.theme - `dark` or `light`.
 * @returns {string | undefined} The value in this theme.
 */
const resolveValue = ({ value, theme }) => {
  const token = value?.match(/^var\((--[\w-]+)\)$/)?.[1];

  return token ? TOKENS[theme][token] : value;
};

/**
 * Reads how a red button looks in a theme.
 *
 * @param {object} params
 * @param {string} params.path - Path of its stylesheet, from `src`.
 * @param {string} params.selector - Selector of the state to read.
 * @param {string} params.theme - `dark` or `light`.
 * @returns {{ color?: string, background?: string, border?: string, filter?: string }} Its values.
 */
const readButtonLook = ({ path, selector, theme }) => {
  const declarations = readDeclarations({ css: compileStylesheet(path), selector });
  const read = property => resolveValue({ value: declarations[property], theme });

  return {
    color: read('color'),
    background: read('background-color'),
    border: read('border-color'),
    filter: read('filter')
  };
};

describe('the red buttons', () => {
  it.each(RED_BUTTON_CASES)(
    'are readable in $name, in the $theme theme, $state',
    ({ path, selector, suffix, theme, color, background, filter }) => {
      const look = readButtonLook({ path, selector: `${selector}${suffix}`, theme });
      const brightness = Number(filter?.match(/^brightness\((.+)\)$/)?.[1] ?? 1);

      expect(look).toEqual({ color, background, border: background, filter });
      expect(computeContrast({ color, background, brightness }))
        .toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    }
  );
});

describe('the green of a success', () => {
  // A line of the list of plugins is on the surface at rest, and on the raised color under the mouse
  it.each([
    { theme: DARK, line: 'at rest', surface: '--pb-surface' },
    { theme: DARK, line: 'under the mouse', surface: '--pb-raised' },
    { theme: LIGHT, line: 'at rest', surface: '--pb-surface' },
    { theme: LIGHT, line: 'under the mouse', surface: '--pb-raised' }
  ])('is readable in a pill, in the $theme theme, on a line $line', ({ theme, surface }) => {
    const tokens = TOKENS[theme];

    expect(computeContrast({
      color: tokens['--pb-ok'], background: tokens['--pb-ok-bg'], surface: tokens[surface]
    })).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it.each([DARK, LIGHT])(
    'is readable on a card, as the state of the API and the checks, in the %s theme',
    theme => {
      expect(computeContrast({
        color: TOKENS[theme]['--pb-ok'], background: TOKENS[theme]['--pb-surface']
      })).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    }
  );

  it.each([DARK, LIGHT])('is visible as the tick of the toast, in the %s theme', theme => {
    const tokens = TOKENS[theme];

    expect(computeContrast({
      color: tokens['--pb-ok'], background: tokens['--pb-ok-bg'], surface: tokens['--pb-control']
    })).toBeGreaterThanOrEqual(MIN_ICON_CONTRAST);
  });

  it('keeps its background in the light theme', () => {
    expect(TOKENS[LIGHT]['--pb-ok']).toBe('#167345');
    expect(TOKENS[LIGHT]['--pb-ok-bg']).toBe('rgba(30, 142, 87, 0.10)');
  });
});

describe('the name at the foot of the drawn pedal', () => {
  const pedal = readDeclarations({
    css: compileStylesheet(GHOST_PEDAL_PATH), selector: '.ghost-pedal-strong'
  });

  it.each([DARK, LIGHT])('is readable in the preview of a new plugin, in the %s theme', theme => {
    expect(computeContrast({
      color: resolveValue({ value: pedal['--ghost-pedal-ink'], theme }),
      background: GHOST_PEDAL_FOOT_SHADE,
      surface: resolveValue({ value: pedal['--ghost-pedal-color'], theme })
    })).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });
});

describe('the pill of the unsaved changes', () => {
  it.each([DARK, LIGHT])('is readable on the page, in the %s theme', theme => {
    const tokens = TOKENS[theme];

    expect(computeContrast({
      color: tokens['--pb-accent-text'],
      background: tokens['--pb-accent-tint'],
      surface: tokens['--pb-bg']
    })).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });
});
