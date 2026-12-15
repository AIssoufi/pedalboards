// Dependencies
import { render } from '@testing-library/react';

// Components
import LogoMark from '.';

/**
 * Renders the mark and returns its SVG.
 *
 * @param {import('.').LogoMarkProps} [props]
 * @returns {SVGSVGElement} The SVG of the mark.
 */
const renderMark = props => render(<LogoMark {...props} />).container.querySelector('svg');

it('draws the mark in its 64 by 64 box, 28 pixels square by default', () => {
  const svg = renderMark();

  expect(svg.getAttribute('viewBox')).toBe('0 0 64 64');
  expect(svg.getAttribute('width')).toBe('28');
  expect(svg.getAttribute('height')).toBe('28');
});

it('hides the mark from screen readers and from the keyboard', () => {
  const svg = renderMark();

  expect(svg.getAttribute('aria-hidden')).toBe('true');
  expect(svg.getAttribute('focusable')).toBe('false');
});

it('draws the stem and the knob in the accent, the knob face in the ink used on it', () => {
  const svg = renderMark();

  expect(svg.querySelector('rect.logo-mark-ink').getAttribute('x')).toBe('13');
  expect(svg.querySelector('circle.logo-mark-ink').getAttribute('r')).toBe('17');
  expect(svg.querySelector('circle.logo-mark-face').getAttribute('r')).toBe('8.5');
  expect(svg.querySelector('path.logo-mark-pointer').getAttribute('d')).toBe('M35 27L38.21 22.41');
});

it('gives no raw colour to the shapes, whose style reads the tokens', () => {
  const svg = renderMark();

  svg.querySelectorAll('rect, circle, path').forEach(shape => {
    expect(shape.hasAttribute('fill')).toBe(false);
    expect(shape.hasAttribute('stroke')).toBe(false);
  });
});

it('puts the baseline of the text after it on the bottom of the knob', () => {
  expect(renderMark().style.verticalAlign).toBe('-8.75px');
});

it('draws the mark at the size asked for', () => {
  const svg = renderMark({ size: 16 });

  expect(svg.getAttribute('width')).toBe('16');
  expect(svg.getAttribute('height')).toBe('16');
  expect(svg.style.verticalAlign).toBe('-5px');
});

it.each([
  ['zero', 0],
  ['a negative size', -10],
  ['NaN', Number.NaN],
  ['a string', '16']
])('draws the default mark for %s', (_label, size) => {
  const svg = renderMark({ size });

  expect(svg.getAttribute('width')).toBe('28');
  expect(svg.style.verticalAlign).toBe('-8.75px');
});
