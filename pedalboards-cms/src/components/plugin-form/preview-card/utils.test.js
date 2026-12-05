// Utils
import { toKnobCount } from './utils';

describe('toKnobCount', () => {
  it.each([
    [0, 1],
    [1, 1],
    [3, 3],
    [4, 4],
    [8, 4]
  ])('draws %p controls with %p knobs', (portCount, knobCount) => {
    expect(toKnobCount(Array.from({ length: portCount }))).toBe(knobCount);
  });

  it.each([undefined, null, 'Blend', 3])('draws one knob for %p', controlPorts => {
    expect(toKnobCount(controlPorts)).toBe(1);
  });
});
