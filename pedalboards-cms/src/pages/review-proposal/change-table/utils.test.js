// Utils
import {
  formatControl, formatField, formatFieldValue, toChangeRows, toFieldCountText, toOtherFieldsText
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

describe('formatField', () => {
  it.each([
    ['systems', { macos: ['au', 'vst3'], windows: [], linux: ['lv2'] }, 'Linux: LV2\nWindows\nmacOS: VST3, AU'],
    ['systems', { windows: null }, 'Windows'],
    ['systems', {}, '(none)'],
    ['systems', { amiga: ['lv2'] }, '(none)'],
    ['systems', 'linux', '(none)'],
    ['systems', null, '(none)'],
    ['price', 'free', 'Free'],
    ['price', 'paid', 'Paid'],
    ['price', 'cheap', 'cheap'],
    ['price', null, '(none)'],
    ['author', { name: ' Léa Martin ', avatarUrl: '' }, 'Léa Martin'],
    ['author', { name: 'Léa Martin', avatarUrl: 'https://lm-audio.example/lea.png' }, 'Léa Martin\nhttps://lm-audio.example/lea.png'],
    ['author', { name: '', avatarUrl: '' }, '(none)'],
    ['author', null, '(none)'],
    ['officialUrl', 'javascript:alert(1)', 'javascript:alert(1)'],
    ['licence', null, '(none)']
  ])('writes the %s %j as %j', (field, value, text) => {
    expect(formatField({ field, source: { [field]: value } })).toBe(text);
  });

  it.each([undefined, null, {}])('writes a field of %j as none', (source) => {
    expect(formatField({ field: 'price', source })).toBe('(none)');
    expect(formatField({ field: 'systems', source })).toBe('(none)');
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

  it('puts each changed fact beside the one of the site, a removed one and an unknown one as none', () => {
    const plugin = { ...BITCRUSHER, officialUrl: 'http://lm-audio.example/bitcrusher', licence: 'GPL-3.0-or-later', price: 'free' };
    const submission = {
      kind: 'update',
      fields: {
        package: 'LM Audio',
        licence: null,
        systems: { windows: ['vst3'], linux: ['lv2'] },
        officialUrl: 'https://www.lm-audio.example/plugins/bitcrusher'
      }
    };

    expect(toChangeRows({ submission, plugin })).toEqual([
      {
        key: 'officialUrl',
        label: 'Official page',
        now: 'http://lm-audio.example/bitcrusher',
        proposed: 'https://www.lm-audio.example/plugins/bitcrusher'
      },
      {
        key: 'systems', label: 'Runs on', now: '(none)', proposed: 'Linux: LV2\nWindows: VST3'
      },
      {
        key: 'licence', label: 'Licence', now: 'GPL-3.0-or-later', proposed: '(none)'
      },
      {
        key: 'package', label: 'Download name', now: '(none)', proposed: 'LM Audio'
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
        author: { name: 'Tom Becker', avatarUrl: '' },
        categories: [],
        price: 'paid',
        licence: null,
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
        key: 'author', label: 'Author', now: null, proposed: 'Tom Becker'
      },
      {
        key: 'price', label: 'Price', now: null, proposed: 'Paid'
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

describe('toOtherFieldsText', () => {
  it('names the fields that an update leaves alone, in the order of the form and without the controls', () => {
    const fields = {
      officialUrl: 'https://lm-audio.example', systems: { linux: [] }, licence: null, package: 'LM Audio'
    };

    expect(toOtherFieldsText({ kind: 'update', fields }))
      .toBe('Unchanged: Name, Label, Brand, Version, LV2 identifier, Author, Categories, Description, Price.');
  });

  it('names the published facts of an update sent without them as unchanged', () => {
    expect(toOtherFieldsText({ kind: 'update', fields: { name: 'LM Crusher' } }))
      .toMatch(/Description, Official page, Runs on, Price, Licence, Download name\.$/);
  });

  it('names the fields that a new plugin leaves empty', () => {
    const fields = {
      name: 'LM Octaver',
      label: '',
      brand: 'LM Audio',
      version: '1:1.0-0',
      author: { name: 'Léa Martin', avatarUrl: '' },
      categories: ['Spectral'],
      description: 'Adds one octave below.',
      officialUrl: 'https://lm-audio.example',
      systems: { linux: ['lv2'] },
      price: 'free',
      licence: null
    };

    expect(toOtherFieldsText({ kind: 'new', fields })).toBe('Left empty: Label, LV2 identifier, Licence, Download name.');
  });

  it('gives an empty text when every field has its row', () => {
    const fields = Object.fromEntries([
      'name', 'label', 'brand', 'version', 'uri', 'author', 'categories', 'description', 'officialUrl', 'systems', 'price',
      'licence', 'package'
    ].map(field => [field, null]));

    expect(toOtherFieldsText({ kind: 'update', fields })).toBe('');
  });

  it.each([undefined, null, {}, { fields: ['name'] }])('names every field as empty for %j', (submission) => {
    expect(toOtherFieldsText(submission)).toMatch(/^Left empty: Name, .*, Download name\.$/);
  });
});

describe('toFieldCountText', () => {
  it.each([[0, '0 fields'], [1, '1 field'], [3, '3 fields']])('counts %i rows', (count, text) => {
    expect(toFieldCountText(count)).toBe(text);
  });
});
