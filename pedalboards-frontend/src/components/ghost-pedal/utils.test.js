// Constants
import { DEFAULT_KNOB_COUNT, MAX_KNOB_COUNT } from './constants';

// Utils
import { buildGhostPedalClassName, toKnobCount } from './utils';

describe('toKnobCount', () => {
  it.each([0, 1, 3, MAX_KNOB_COUNT])('keeps %j knobs', (count) => {
    expect(toKnobCount(count)).toBe(count);
  });

  it('caps the knobs at the most that fit', () => {
    expect(toKnobCount(MAX_KNOB_COUNT + 5)).toBe(MAX_KNOB_COUNT);
  });

  it.each([undefined, null, -1, 1.5, '3', Number.NaN, Infinity])('reads %j as the default count', (value) => {
    expect(toKnobCount(value)).toBe(DEFAULT_KNOB_COUNT);
  });
});

describe('buildGhostPedalClassName', () => {
  it('adds the tone and the class of the parent', () => {
    expect(buildGhostPedalClassName({ tone: 'strong', className: 'error-pedal' }))
      .toBe('ghost-pedal ghost-pedal-strong error-pedal');
  });

  it('is faint without a tone or a class', () => {
    expect(buildGhostPedalClassName()).toBe('ghost-pedal ghost-pedal-faint');
  });

  it.each(['loud', 1, null])('reads the tone %j as faint', (tone) => {
    expect(buildGhostPedalClassName({ tone })).toBe('ghost-pedal ghost-pedal-faint');
  });

  it.each(['', '  ', 3, null])('leaves out the class %j of the parent', (className) => {
    expect(buildGhostPedalClassName({ className })).toBe('ghost-pedal ghost-pedal-faint');
  });

  it('trims the class of the parent', () => {
    expect(buildGhostPedalClassName({ className: ' slot-pedal ' })).toBe('ghost-pedal ghost-pedal-faint slot-pedal');
  });
});
