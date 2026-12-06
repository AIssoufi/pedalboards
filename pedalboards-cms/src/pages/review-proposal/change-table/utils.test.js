// Utils
import {
  formatControl, formatFieldValue, toChangeRows, toFieldCountText
} from './utils';

const BITCRUSHER = {
  _id: 'lm-bitcrusher',
  name: 'LM Bitcrusher',
  description: 'Reduces the bit depth and the sample rate.',
  categories: ['Distortion'],
  controlPorts: [
    {
      name: 'Bits', min: 1, max: 16, default: 8
    },
    {
      name: 'Rate', min: 0, max: 1, default: 1
    },
    {
      name: 'Tone', min: 0, max: 10, default: 5
    }
  ]
};

describe('formatFieldValue', () => {
  it.each([
    [' A delay. ', 'A delay.'],
    [['Delay', ' Reverb ', '', 3], 'Delay, Reverb'],
    [2, '2'],
    [0, '0'],
    ['', '(none)'],
    [[], '(none)'],
    [null, '(none)'],
    [undefined, '(none)'],
    [Number.NaN, '(none)'],
    [{ text: 'x' }, '(none)']
  ])('writes %j as %j', (value, text) => {
    expect(formatFieldValue(value)).toBe(text);
  });
});

describe('formatControl', () => {
  it('writes the range of a control', () => {
    expect(formatControl({
      name: 'Bits', min: 1, max: 16, default: 8
    })).toBe('min 1, max 16, default 8');
  });

  it.each([null, undefined, {}])('writes the missing values of %j as none', (control) => {
    expect(formatControl(control)).toBe('min (none), max (none), default (none)');
  });
});

describe('toChangeRows', () => {
  it('puts each changed field of an update beside its value on the site, in the order of the form', () => {
    const submission = {
      kind: 'update',
      fields: { description: 'Crushes bits.', categories: ['Distortion', 'Lo-fi'], name: 'LM Crusher' }
    };

    expect(toChangeRows({ submission, plugin: BITCRUSHER })).toEqual([
      {
        key: 'name', label: 'Name', now: 'LM Bitcrusher', proposed: 'LM Crusher'
      },
      {
        key: 'categories', label: 'Categories', now: 'Distortion', proposed: 'Distortion, Lo-fi'
      },
      {
        key: 'description', label: 'Description', now: 'Reduces the bit depth and the sample rate.', proposed: 'Crushes bits.'
      }
    ]);
  });

  it('compares the controls one by one: changed, added, then removed', () => {
    const submission = {
      kind: 'update',
      fields: {
        controlPorts: [
          {
            name: 'Bits', min: 1, max: 24, default: 8
          },
          {
            name: ' Rate ', min: 0, max: 1, default: 1
          },
          {
            name: 'Mix', min: 0, max: 1, default: 1
          }
        ]
      }
    };

    expect(toChangeRows({ submission, plugin: BITCRUSHER })).toEqual([
      {
        key: 'control-Bits', label: 'Control "Bits"', now: 'min 1, max 16, default 8', proposed: 'min 1, max 24, default 8'
      },
      {
        key: 'control-Mix', label: 'Control "Mix"', now: '(none)', proposed: 'new: min 0, max 1, default 1'
      },
      {
        key: 'control-Tone', label: 'Control "Tone"', now: 'min 0, max 10, default 5', proposed: 'removed'
      }
    ]);
  });

  it('shows an update of a plugin that is gone with nothing on the site', () => {
    const submission = { kind: 'update', fields: { brand: 'LM', controlPorts: [{ name: 'Mix', min: 0, max: 1, default: 1 }] } };

    expect(toChangeRows({ submission, plugin: null })).toEqual([
      {
        key: 'brand', label: 'Brand', now: '(none)', proposed: 'LM'
      },
      {
        key: 'control-Mix', label: 'Control "Mix"', now: '(none)', proposed: 'new: min 0, max 1, default 1'
      }
    ]);
  });

  it('lists each field that a new plugin fills, then its controls', () => {
    const submission = {
      kind: 'new',
      fields: {
        name: 'TB Fuzz',
        label: '',
        version: '1.0.0',
        categories: [],
        controlPorts: [{
          name: 'Fuzz', min: 0, max: 10, default: 7
        }, { name: '' }]
      }
    };

    expect(toChangeRows({ submission, plugin: BITCRUSHER })).toEqual([
      {
        key: 'name', label: 'Name', now: null, proposed: 'TB Fuzz'
      },
      {
        key: 'version', label: 'Version', now: null, proposed: '1.0.0'
      },
      {
        key: 'control-Fuzz', label: 'Control "Fuzz"', now: null, proposed: 'min 0, max 10, default 7'
      }
    ]);
  });

  it('gives no row for an update of the picture alone', () => {
    expect(toChangeRows({ submission: { kind: 'update', fields: {}, hasImage: true }, plugin: BITCRUSHER })).toEqual([]);
  });

  it.each([
    undefined,
    {},
    { submission: null },
    { submission: { kind: 'update', fields: null } },
    { submission: { kind: 'update', fields: ['name'] } },
    { submission: { kind: 'update', fields: { controlPorts: 'Bits' } }, plugin: { controlPorts: 'x' } }
  ])('gives no row for %j', (params) => {
    expect(toChangeRows(params)).toEqual([]);
  });
});

describe('toFieldCountText', () => {
  it.each([[0, '0 fields'], [1, '1 field'], [3, '3 fields']])('counts %i rows', (count, text) => {
    expect(toFieldCountText(count)).toBe(text);
  });
});
