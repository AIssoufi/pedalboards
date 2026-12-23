import { measureContrast, parseComputedColor, readTextColors } from './contrast.mjs';

const BLACK = 'rgb(0, 0, 0)';
const WHITE = 'rgb(255, 255, 255)';
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

const MAX_CONTRAST = 21;
const NO_CONTRAST = 1;

describe('parseComputedColor', () => {
  it.each([
    { text: 'rgb(12, 12, 14)', expected: { channels: [12, 12, 14], alpha: 1 } },
    { text: 'rgba(255, 178, 36, 0.08)', expected: { channels: [255, 178, 36], alpha: 0.08 } },
    { text: TRANSPARENT, expected: { channels: [0, 0, 0], alpha: 0 } },
    { text: 'rgb(12.5, 0, 0)', expected: { channels: [12.5, 0, 0], alpha: 1 } }
  ])('reads $text', ({ text, expected }) => {
    expect(parseComputedColor(text)).toEqual(expected);
  });

  it.each([
    '', '#0C0C0E', 'red', 'transparent', 'rgb(12, 12)', 'color(srgb 1 0 0)', 'rgb(1, 2, 3) none', null, undefined, 12
  ])('refuses %s, which it cannot read', (text) => {
    expect(() => parseComputedColor(text)).toThrow(TypeError);
  });
});

describe('measureContrast', () => {
  it.each([
    { name: 'black on white', color: BLACK, background: WHITE },
    { name: 'white on black', color: WHITE, background: BLACK }
  ])('gives the highest ratio for $name', ({ color, background }) => {
    expect(measureContrast({ color, backgrounds: [background] })).toBeCloseTo(MAX_CONTRAST);
  });

  it('gives 1 for a text of the color of its background', () => {
    expect(measureContrast({ color: 'rgb(90, 90, 98)', backgrounds: ['rgb(90, 90, 98)'] })).toBe(NO_CONTRAST);
  });

  it.each([
    { color: 'rgb(118, 118, 118)', expected: 4.54 },
    { color: 'rgb(119, 119, 119)', expected: 4.48 }
  ])('tells $color on white from the minimum of 4.5, as WCAG does', ({ color, expected }) => {
    expect(measureContrast({ color, backgrounds: [WHITE] })).toBeCloseTo(expected, 2);
  });

  it('draws a translucent background over the one behind it', () => {
    const translucent = measureContrast({ color: BLACK, backgrounds: ['rgba(255, 255, 255, 0.5)', BLACK, WHITE] });
    const seen = measureContrast({ color: BLACK, backgrounds: ['rgb(127.5, 127.5, 127.5)'] });

    expect(translucent).toBeCloseTo(seen);
  });

  it('draws a translucent text over its background', () => {
    const translucent = measureContrast({ color: 'rgba(0, 0, 0, 0.5)', backgrounds: [WHITE] });
    const seen = measureContrast({ color: 'rgb(127.5, 127.5, 127.5)', backgrounds: [WHITE] });

    expect(translucent).toBeCloseTo(seen);
  });

  it.each([
    { name: 'without a background', backgrounds: [] },
    { name: 'on transparent backgrounds only', backgrounds: [TRANSPARENT, TRANSPARENT] }
  ])('takes the page as white $name', ({ backgrounds }) => {
    expect(measureContrast({ color: BLACK, backgrounds })).toBeCloseTo(MAX_CONTRAST);
  });

  it('refuses a background that it cannot read, rather than measuring without it', () => {
    expect(() => measureContrast({ color: BLACK, backgrounds: ['color(srgb 1 1 1)'] })).toThrow(TypeError);
  });
});

describe('readTextColors', () => {
  /**
   * Adds a text in a button to the page. jsdom animates nothing, so each element gets the
   * transitions asked for.
   *
   * @param {Object} [params]
   * @param {{ finished: Promise<unknown> }[]} [params.buttonAnimations] - Transitions of the button.
   * @returns {{ text: HTMLElement, button: HTMLElement }} The elements.
   */
  const addTextInButton = ({ buttonAnimations = [] } = {}) => {
    const button = document.createElement('button');
    const text = document.createElement('span');
    button.style.backgroundColor = 'rgb(1, 2, 3)';
    text.style.color = 'rgb(4, 5, 6)';
    button.append(text);
    document.body.append(button);
    for (const element of [text, document.body, document.documentElement]) {
      element.getAnimations = () => [];
    }
    button.getAnimations = () => buttonAnimations;
    return { text, button };
  };

  afterEach(() => {
    document.body.replaceChildren();
    delete document.body.getAnimations;
    delete document.documentElement.getAnimations;
  });

  it('gives the color of the text, and the backgrounds from its element to the root', async () => {
    const { text } = addTextInButton();

    await expect(readTextColors(text)).resolves.toEqual({
      color: 'rgb(4, 5, 6)', backgrounds: [TRANSPARENT, 'rgb(1, 2, 3)', TRANSPARENT, TRANSPARENT]
    });
  });

  it('reads the colors once the transition of a parent is over', async () => {
    const transition = Promise.withResolvers();
    const { text, button } = addTextInButton({ buttonAnimations: [{ finished: transition.promise }] });

    const colors = readTextColors(text);
    button.style.backgroundColor = 'rgb(7, 8, 9)';
    transition.resolve();

    expect((await colors).backgrounds).toContain('rgb(7, 8, 9)');
  });

  it('reads the colors after a transition that the browser cancelled', async () => {
    const { text } = addTextInButton({ buttonAnimations: [{ finished: Promise.reject(new Error('cancelled')) }] });

    expect((await readTextColors(text)).color).toBe('rgb(4, 5, 6)');
  });
});
