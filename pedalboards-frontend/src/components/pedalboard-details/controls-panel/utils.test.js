// Utils
import {
  buildRangeText,
  formatControlValue,
  pickStep,
  readSliderValue,
  toBounds,
  toControls,
  toDefaultValues,
  toKnobStyle
} from './utils';

describe('toBounds', () => {
  it('keeps bounds in order', () => {
    expect(toBounds({ min: 20, max: 3400 })).toEqual({ min: 20, max: 3400 });
  });

  it('puts reversed bounds in order', () => {
    expect(toBounds({ min: 1, max: 0 })).toEqual({ min: 0, max: 1 });
  });

  it('rounds the numbers of the API to 4 decimals', () => {
    expect(toBounds({ min: 0.10000000149011612, max: 0.8999999761581421 })).toEqual({ min: 0.1, max: 0.9 });
  });

  it.each([
    [{}, { min: 0, max: 1 }],
    [undefined, { min: 0, max: 1 }],
    [{ min: 'a', max: null }, { min: 0, max: 1 }],
    [{ min: NaN, max: Infinity }, { min: 0, max: 1 }]
  ])('gives 0 to 1 for %j, which holds no bound', (port, expected) => {
    expect(toBounds(port)).toEqual(expected);
  });

  it.each([
    [{ max: 100 }, { min: 0, max: 100 }],
    [{ max: 0 }, { min: -1, max: 0 }],
    [{ max: -20 }, { min: -21, max: -20 }]
  ])('sets a missing lowest value from the highest one of %j', (port, expected) => {
    expect(toBounds(port)).toEqual(expected);
  });

  it.each([
    [{ min: 0 }, { min: 0, max: 1 }],
    [{ min: -60 }, { min: -60, max: 1 }],
    [{ min: 20 }, { min: 20, max: 21 }]
  ])('sets a missing highest value from the lowest one of %j', (port, expected) => {
    expect(toBounds(port)).toEqual(expected);
  });

  it('widens equal bounds by 1', () => {
    expect(toBounds({ min: 5, max: 5 })).toEqual({ min: 5, max: 6 });
  });

  it('reads a negative zero as zero', () => {
    expect(Object.is(toBounds({ min: -0.00001, max: 1 }).min, 0)).toBe(true);
  });
});

describe('pickStep', () => {
  it.each([
    ['a switch', { min: 0, max: 1, defaultValue: 0 }],
    ['a selector', { min: 0, max: 29, defaultValue: 0 }],
    ['a whole range around zero', { min: -12, max: 12, defaultValue: 0 }],
    ['the widest selector', { min: -30, max: 0, defaultValue: -25 }]
  ])('moves %s by 1', (description, control) => {
    expect(pickStep(control)).toBe(1);
  });

  it.each([
    ['0 to 1 with a decimal default', { min: 0, max: 1, defaultValue: 0.27 }, 0.01],
    ['a frequency', { min: 20, max: 3400, defaultValue: 2500 }, 10],
    ['a wide frequency', { min: 20, max: 20000, defaultValue: 1000 }, 10],
    ['a whole range wider than a selector', { min: -20, max: 20, defaultValue: 0 }, 0.1],
    ['a percentage', { min: 0, max: 100, defaultValue: 50 }, 1],
    ['a MIDI value', { min: 0, max: 127, defaultValue: 64 }, 1],
    ['a sample rate', { min: 0, max: 192000, defaultValue: 48000 }, 1000]
  ])('gives %s at least 100 positions', (description, control, expected) => {
    expect(pickStep(control)).toBe(expected);
  });

  it('takes a finer step that keeps the default on a step', () => {
    expect(pickStep({ min: 0, max: 1000, defaultValue: 2.5 })).toBe(0.1);
  });

  it('stops at 0.01 when no step holds the default', () => {
    expect(pickStep({ min: 0, max: 1, defaultValue: 0.123 })).toBe(0.01);
  });

  it('gives a narrow range its finest step', () => {
    expect(pickStep({ min: 0, max: 0.5, defaultValue: 0.25 })).toBe(0.01);
  });

  it('reads a decimal bound as a continuous control', () => {
    expect(pickStep({ min: 0.5, max: 2, defaultValue: 1 })).toBe(0.01);
  });
});

describe('toControls', () => {
  it('builds a control of each port', () => {
    expect(toControls([
      { name: 'Mode', min: 0, max: 1, default: 0 },
      { name: 'Q', min: 0, max: 1, default: 0.27000001072883606 }
    ])).toEqual([
      {
        key: '0', name: 'Mode', min: 0, max: 1, defaultValue: 0, step: 1
      },
      {
        key: '1', name: 'Q', min: 0, max: 1, defaultValue: 0.27, step: 0.01
      }
    ]);
  });

  it('puts reversed bounds in order, keeping the default between them', () => {
    expect(toControls([{ name: 'Gain', min: 10, max: -10, default: 2 }])[0]).toMatchObject({
      min: -10, max: 10, defaultValue: 2
    });
  });

  it.each([
    ['above the range', 5, 1],
    ['below the range', -5, 0]
  ])('keeps a default %s within the bounds', (description, portDefault, expected) => {
    expect(toControls([{ name: 'Mix', min: 0, max: 1, default: portDefault }])[0].defaultValue).toBe(expected);
  });

  it.each([undefined, null, 'high', NaN])('starts at the lowest value without a default, for %j', (portDefault) => {
    expect(toControls([{ name: 'Mix', min: 2, max: 8, default: portDefault }])[0].defaultValue).toBe(2);
  });

  it('builds a control of a port that misses its bounds', () => {
    expect(toControls([{ name: 'Level', default: 0.5 }])[0]).toMatchObject({
      min: 0, max: 1, defaultValue: 0.5, step: 0.01
    });
  });

  it.each([undefined, '', '   ', 3, { en: 'Gain' }])('names a control without a name, %j, by its position', (name) => {
    expect(toControls([{ name: 'Gain' }, { name }])[1].name).toBe('Control 2');
  });

  it('trims the name', () => {
    expect(toControls([{ name: '  Drive ' }])[0].name).toBe('Drive');
  });

  it('skips the entries that are not objects', () => {
    expect(toControls([null, 'Gain', 3, ['Gain'], { name: 'Drive' }]).map(control => control.name)).toEqual(['Drive']);
  });

  it.each([undefined, null, 'ports', { name: 'Gain' }])('gives no control for %j', (controlPorts) => {
    expect(toControls(controlPorts)).toEqual([]);
  });
});

describe('toDefaultValues', () => {
  it('gives the default of each control', () => {
    expect(toDefaultValues(toControls([{ default: 0.5 }, { min: 20, max: 3400, default: 2500 }]))).toEqual([0.5, 2500]);
  });

  it('gives nothing without a control', () => {
    expect(toDefaultValues([])).toEqual([]);
  });
});

describe('formatControlValue', () => {
  it.each([
    [{ value: 0.27, step: 0.01 }, '0.27'],
    [{ value: 0, step: 0.01 }, '0.00'],
    [{ value: 2500, step: 10 }, '2500'],
    [{ value: 1, step: 1 }, '1'],
    [{ value: -2.5, step: 0.1 }, '-2.5'],
    [{ value: -0, step: 1 }, '0']
  ])('writes %j as %j', (params, expected) => {
    expect(formatControlValue(params)).toBe(expected);
  });
});

describe('buildRangeText', () => {
  it('writes the bounds and the default', () => {
    expect(buildRangeText({ min: 0, max: 1, defaultValue: 0.27 })).toBe('0 to 1, default 0.27');
  });

  it('writes large numbers without separators', () => {
    expect(buildRangeText({ min: 20, max: 20000, defaultValue: 1000 })).toBe('20 to 20000, default 1000');
  });

  it('writes negative bounds', () => {
    expect(buildRangeText({ min: -60, max: 6, defaultValue: -12 })).toBe('-60 to 6, default -12');
  });
});

describe('toKnobStyle', () => {
  it.each([
    [{ value: 0, min: 0, max: 1 }, 0],
    [{ value: 1, min: 0, max: 1 }, 1],
    [{ value: 2500, min: 20, max: 3400 }, (2500 - 20) / 3380],
    [{ value: -10, min: -20, max: 20 }, 0.25]
  ])('turns the knob of %j by %d', (params, expected) => {
    expect(toKnobStyle(params)['--knob-turn']).toBeCloseTo(expected);
  });

  it.each([
    [{ value: 5, min: 0, max: 1 }, 1],
    [{ value: -5, min: 0, max: 1 }, 0]
  ])('keeps the turn of %j between 0 and 1', (params, expected) => {
    expect(toKnobStyle(params)['--knob-turn']).toBe(expected);
  });
});

describe('readSliderValue', () => {
  it.each([['0.27', 0.27], ['2500', 2500], ['-3', -3]])('reads %j', (text, expected) => {
    expect(readSliderValue({ text, fallback: 0 })).toBe(expected);
  });

  it.each(['', '  ', 'abc', undefined, null, 3])('keeps the fallback for %j', (text) => {
    expect(readSliderValue({ text, fallback: 0.5 })).toBe(0.5);
  });
});
