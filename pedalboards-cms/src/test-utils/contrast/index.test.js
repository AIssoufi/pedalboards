// Utils
import { computeContrast, parseColor } from './index';

describe('parseColor', () => {
  it.each([
    ['#FF6B5E', { channels: [255, 107, 94], alpha: 1 }],
    ['#ff6b5e', { channels: [255, 107, 94], alpha: 1 }],
    ['rgba(30, 142, 87, 0.10)', { channels: [30, 142, 87], alpha: 0.1 }],
    ['rgba(0,0,0,0)', { channels: [0, 0, 0], alpha: 0 }]
  ])('reads %s', (color, expected) => {
    expect(parseColor(color)).toEqual(expected);
  });

  it.each([
    undefined, null, '', 'red', '#FFF', '#GGGGGG', 'var(--pb-ok)', 'rgba(1, 2, 3)'
  ])('refuses %s', color => {
    expect(() => parseColor(color)).toThrow(TypeError);
  });
});

describe('computeContrast', () => {
  it('goes from 1, for the same color, to 21, for black on white', () => {
    expect(computeContrast({ color: '#167345', background: '#167345' })).toBe(1);
    expect(computeContrast({ color: '#000000', background: '#FFFFFF' })).toBeCloseTo(21);
  });

  it('gives the same ratio when the two colors swap', () => {
    expect(computeContrast({ color: '#FFFFFF', background: '#D93A2B' }))
      .toBe(computeContrast({ color: '#D93A2B', background: '#FFFFFF' }));
  });

  it('sees the surface through a background that is not opaque', () => {
    const color = '#000000';

    expect(computeContrast({ color, background: 'rgba(0, 0, 0, 0)', surface: '#FFFFFF' }))
      .toBeCloseTo(21);
    expect(computeContrast({ color, background: 'rgba(0, 0, 0, 1)', surface: '#FFFFFF' })).toBe(1);
  });

  it('brightens the text and its background, up to white', () => {
    expect(computeContrast({ color: '#808080', background: '#FFFFFF', brightness: 2 })).toBe(1);
  });
});
