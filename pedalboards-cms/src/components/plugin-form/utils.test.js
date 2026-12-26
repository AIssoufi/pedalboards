// Utils
import {
  addCategories,
  buildChangedFormData,
  buildPluginFormData,
  countProblems,
  toControlPorts,
  toFirstProblemId,
  toFormValues,
  toLeaveDescription,
  toPictureError,
  toPluginId,
  toPortError,
  toPortFieldId,
  toPortProblemField,
  toPortRows,
  toProblemSummary,
  toPreviewDetails,
  toSavedMessage,
  toShownErrors,
  toSaveStatus,
  toShownName,
  validatePluginForm
} from './utils';

// Constants
import { CHECKED_FIELDS, FIELD_IDS } from './constants';

const AUTOFILTER = {
  _id: 'c-autofilter',
  name: 'AutoFilter',
  label: 'AutoFilter',
  brand: 'CAPS',
  version: '1:9.24-9',
  uri: 'http://moddevices.com/plugins/caps/AutoFilter',
  categories: ['Filter'],
  description: 'A versatile selection of filters.',
  author: { name: 'MOD Team', avatarUrl: '', homepage: 'https://moddevices.com' },
  controlPorts: [
    {
      name: 'Mode', default: 0, min: 0, max: 1, symbol: 'mode'
    },
    {
      name: 'Frequency', default: 2500, min: 20, max: 3400
    }
  ]
};

const VALID_PORT = {
  name: 'Drive', default: '0.4', min: '0', max: '1'
};

// A picture of the given type and size, as a file input gives it
const makePicture = ({ type = 'image/png', size = 1024 } = {}) => (
  new File([new Uint8Array(size)], 'pedal.png', { type })
);

describe('toPluginId', () => {
  it.each([
    ['MDA Overdrive', 'mda-overdrive'],
    ['  C* AutoFilter  ', 'c-autofilter'],
    ['Élan Vital', 'elan-vital'],
    ['TAP -- Reverberator', 'tap-reverberator']
  ])('turns %p into %p, as the API does', (name, id) => {
    expect(toPluginId(name)).toBe(id);
  });

  it.each(['', '  ', '***', undefined, null, 42])('gives no id for %p', name => {
    expect(toPluginId(name)).toBe('');
  });
});

describe('toPortRows', () => {
  it('keeps the values as texts, gives each row a key and keeps the other fields', () => {
    expect(toPortRows({ controlPorts: AUTOFILTER.controlPorts, firstKey: 3 })).toEqual([
      {
        key: 3, name: 'Mode', default: '0', min: '0', max: '1', extra: { symbol: 'mode' }
      },
      {
        key: 4, name: 'Frequency', default: '2500', min: '20', max: '3400', extra: {}
      }
    ]);
  });

  it('keeps texts, and empties values that are neither texts nor finite numbers', () => {
    const [row] = toPortRows({
      controlPorts: [{
        name: 42, default: '0.5', min: NaN, max: null
      }]
    });

    expect(row).toMatchObject({
      name: '', default: '0.5', min: '', max: ''
    });
  });

  it.each([undefined, null, 'ports', [null, 'port', ['Drive']]])('gives no row for %p', ports => {
    expect(toPortRows({ controlPorts: ports })).toEqual([]);
  });

  it('gives no row without parameters', () => {
    expect(toPortRows()).toEqual([]);
  });
});

describe('toFormValues', () => {
  it('fills the form with the plugin to edit', () => {
    expect(toFormValues({ plugin: AUTOFILTER })).toMatchObject({
      name: 'AutoFilter',
      label: 'AutoFilter',
      brand: 'CAPS',
      version: '1:9.24-9',
      uri: 'http://moddevices.com/plugins/caps/AutoFilter',
      categories: ['Filter'],
      description: 'A versatile selection of filters.',
      authorName: 'MOD Team',
      authorAvatarUrl: '',
      picture: null
    });
    expect(toFormValues({ plugin: AUTOFILTER }).controlPorts.map(port => port.name))
      .toEqual(['Mode', 'Frequency']);
  });

  it('gives the published facts of the plugin, empty for the ones that it lacks', () => {
    const plugin = { ...AUTOFILTER, licence: 'MIT', systems: { linux: ['lv2'] } };

    expect(toFormValues({ plugin })).toMatchObject({
      officialUrl: '',
      licence: 'MIT',
      systems: { linux: { isChecked: true, formats: ['lv2'] }, windows: { isChecked: false } }
    });
  });

  it('starts a new plugin with empty fields and the two sample controls', () => {
    const values = toFormValues({ isNew: true });

    expect(values).toMatchObject({
      name: '', brand: '', categories: [], authorName: '', picture: null
    });
    expect(values.controlPorts).toMatchObject([
      {
        name: 'Blend 1', default: '0.25', min: '0', max: '1'
      },
      {
        name: 'Blend 2', default: '0.25', min: '0', max: '1'
      }
    ]);
  });

  it('reads fields of the wrong type as empty, and leaves out blank categories', () => {
    const values = toFormValues({
      plugin: {
        name: 42, author: 'MOD', categories: ['Filter', ' ', 7], controlPorts: 'none'
      }
    });

    expect(values).toMatchObject({
      name: '', authorName: '', categories: ['Filter'], controlPorts: []
    });
  });

  it.each([undefined, null, 'plugin'])('gives an empty form for the plugin %p', plugin => {
    expect(toFormValues({ plugin }).name).toBe('');
  });
});

describe('addCategories', () => {
  it('adds a typed category at the end', () => {
    expect(addCategories({ categories: ['Filter'], text: ' Delay ' })).toEqual(['Filter', 'Delay']);
  });

  it('adds each category of a text separated by commas, once, whatever its case', () => {
    expect(addCategories({ categories: ['Filter'], text: 'Delay, filter,,delay, Reverb' }))
      .toEqual(['Filter', 'Delay', 'Reverb']);
  });

  it.each(['', '  ', ',', undefined, 42])('keeps the list for the text %p', text => {
    expect(addCategories({ categories: ['Filter'], text })).toEqual(['Filter']);
  });

  it('starts a list for categories that are not one', () => {
    expect(addCategories({ categories: 'Filter', text: 'Delay' })).toEqual(['Delay']);
  });

  it('gives an empty list without parameters', () => {
    expect(addCategories()).toEqual([]);
  });
});

describe('toPortError', () => {
  it('accepts a named control whose default lies between its min and its max', () => {
    expect(toPortError(VALID_PORT)).toBe('');
  });

  it.each([['0'], ['1']])('accepts a default equal to a bound, %p', defaultValue => {
    expect(toPortError({ ...VALID_PORT, default: defaultValue })).toBe('');
  });

  it.each(['', '   ', undefined])('asks for a name for %p', name => {
    expect(toPortError({ ...VALID_PORT, name })).toBe('Give this control a name.');
  });

  it.each([
    ['an empty default', { default: '' }],
    ['a default of spaces', { default: ' ' }],
    ['a min in words', { min: 'zero' }],
    ['a max that is not finite', { max: 'Infinity' }],
    ['a missing max', { max: undefined }]
  ])('asks for numbers for %s', (label, change) => {
    expect(toPortError({ ...VALID_PORT, ...change })).toBe('Default, min and max must be numbers.');
  });

  it('refuses a min above the max', () => {
    expect(toPortError({ ...VALID_PORT, min: '2', max: '1' }))
      .toBe('Min must not be greater than max.');
  });

  it.each([['-0.1'], ['1.5']])('refuses the default %p out of its range', defaultValue => {
    expect(toPortError({ ...VALID_PORT, default: defaultValue }))
      .toBe('The default must lie between 0 and 1.');
  });

  it('checks the name first without parameters', () => {
    expect(toPortError()).toBe('Give this control a name.');
  });
});

describe('toPictureError', () => {
  it.each(['image/png', 'image/jpeg', 'image/gif', 'image/webp'])('accepts a %s picture', type => {
    expect(toPictureError({ picture: makePicture({ type }), isNew: true })).toBe('');
  });

  it('accepts a picture of 5 MiB exactly', () => {
    expect(toPictureError({ picture: makePicture({ size: 5 * 1024 * 1024 }) })).toBe('');
  });

  it.each([
    ['an SVG picture', { type: 'image/svg+xml' }],
    ['a picture over 5 MiB', { size: 5 * 1024 * 1024 + 1 }],
    ['a text file', { type: 'text/plain' }]
  ])('refuses %s', (label, file) => {
    expect(toPictureError({ picture: makePicture(file) }))
      .toBe('Use a PNG, JPEG, GIF or WebP picture of 5 MiB at most.');
  });

  it.each([null, undefined, 'pedal.png'])('asks a new plugin for a picture, for %p', picture => {
    expect(toPictureError({ picture, isNew: true }))
      .toBe('Add the pedal picture to create the plugin.');
  });

  it('keeps the current picture of an edited plugin without a new one', () => {
    expect(toPictureError({ picture: null, isNew: false })).toBe('');
  });

  it('accepts no picture without parameters', () => {
    expect(toPictureError()).toBe('');
  });
});

describe('validatePluginForm', () => {
  const validValues = { ...toFormValues({ plugin: AUTOFILTER }), picture: makePicture() };

  it('finds no problem in a valid form', () => {
    expect(validatePluginForm({ values: validValues, isNew: true })).toEqual({
      name: '', brand: '', officialUrl: '', picture: '', controlPorts: ['', '']
    });
  });

  it('refuses a wrong official page', () => {
    const values = { ...validValues, officialUrl: 'mda.example' };

    expect(validatePluginForm({ values }).officialUrl)
      .toBe('Enter a full address that starts with https:// or http://.');
  });

  it.each(['', '  '])('asks for a name for %p', name => {
    expect(validatePluginForm({ values: { ...validValues, name } }).name)
      .toBe('The name is required: it gives the id of the plugin.');
  });

  it('asks for a letter or a digit in a name that gives no id', () => {
    expect(validatePluginForm({ values: { ...validValues, name: '***' } }).name)
      .toBe('Use a letter or a digit in the name: it gives the id of the plugin.');
  });

  it.each(['', '   '])('asks for a brand for %p', brand => {
    expect(validatePluginForm({ values: { ...validValues, brand } }).brand)
      .toBe('The brand is required.');
  });

  it('asks for a picture to create a plugin, not to edit one', () => {
    const values = { ...validValues, picture: null };

    expect(validatePluginForm({ values, isNew: true }).picture)
      .toBe('Add the pedal picture to create the plugin.');
    expect(validatePluginForm({ values, isNew: false }).picture).toBe('');
  });

  it('checks each control, in its order', () => {
    const values = { ...validValues, controlPorts: [VALID_PORT, { ...VALID_PORT, name: '' }] };

    expect(validatePluginForm({ values }).controlPorts).toEqual(['', 'Give this control a name.']);
  });

  it('checks an empty form without parameters', () => {
    expect(validatePluginForm()).toEqual({
      name: 'The name is required: it gives the id of the plugin.',
      brand: 'The brand is required.',
      officialUrl: '',
      picture: '',
      controlPorts: []
    });
  });
});

describe('countProblems', () => {
  it('counts the fields and the controls with a message', () => {
    expect(countProblems({
      name: '',
      brand: 'The brand is required.',
      officialUrl: 'Enter a full address.',
      picture: 'Add it.',
      controlPorts: ['', 'Name it.']
    })).toBe(4);
  });

  it('counts each field that only a proposal checks', () => {
    expect(countProblems({
      label: 'x', version: 'x', uri: 'x', categories: 'x', description: 'x', authorName: 'x', authorAvatarUrl: 'x', licence: 'x', package: 'x'
    })).toBe(9);
  });

  it.each([undefined, null, {}, { controlPorts: 'none' }])('counts no problem for %p', errors => {
    expect(countProblems(errors)).toBe(0);
  });
});

describe('toControlPorts', () => {
  it('saves the values as numbers, the name trimmed, with the other fields of the port', () => {
    const rows = toPortRows({ controlPorts: AUTOFILTER.controlPorts });
    rows[0].name = ' Mode ';
    rows[0].default = '0.5';

    expect(toControlPorts(rows)).toEqual([
      {
        symbol: 'mode', name: 'Mode', default: 0.5, min: 0, max: 1
      },
      {
        name: 'Frequency', default: 2500, min: 20, max: 3400
      }
    ]);
  });

  it.each([undefined, null, 'ports'])('saves no port for %p', rows => {
    expect(toControlPorts(rows)).toEqual([]);
  });
});

describe('buildPluginFormData', () => {
  it('sends each field trimmed, the categories joined, the author, the systems and the controls as JSON', () => {
    const values = {
      ...toFormValues({ plugin: AUTOFILTER }),
      name: ' AutoFilter ',
      categories: ['Filter', 'Delay'],
      authorName: ' MOD Team '
    };
    const formData = buildPluginFormData({ values, author: AUTOFILTER.author });

    expect(Object.fromEntries(formData.entries())).toEqual({
      name: 'AutoFilter',
      label: 'AutoFilter',
      brand: 'CAPS',
      version: '1:9.24-9',
      uri: 'http://moddevices.com/plugins/caps/AutoFilter',
      description: 'A versatile selection of filters.',
      categories: 'Filter, Delay',
      author: JSON.stringify({
        name: 'MOD Team', avatarUrl: '', homepage: 'https://moddevices.com'
      }),
      controlPorts: JSON.stringify([
        {
          symbol: 'mode', name: 'Mode', default: 0, min: 0, max: 1
        },
        {
          name: 'Frequency', default: 2500, min: 20, max: 3400
        }
      ]),
      officialUrl: '',
      systems: '{}',
      price: '',
      licence: '',
      package: ''
    });
  });

  it('sends the chosen picture', () => {
    const picture = makePicture();
    const formData = buildPluginFormData({ values: { name: 'Gate', picture } });

    expect(formData.get('image')).toBe(picture);
  });

  it('sends the copies of the chosen picture beside it', () => {
    const picture = makePicture();
    const small = new File(['small'], '200.webp', { type: 'image/webp' });
    const large = new File(['large'], '400.webp', { type: 'image/webp' });
    const imageCopies = [{ field: 'imageCopy200', file: small }, { field: 'imageCopy400', file: large }];

    const formData = buildPluginFormData({ values: { name: 'Gate', picture }, imageCopies });

    expect(formData.get('image')).toBe(picture);
    expect(formData.get('imageCopy200')).toBe(small);
    expect(formData.get('imageCopy400')).toBe(large);
  });

  it('sends the size of the chosen picture beside it, as text', () => {
    const picture = makePicture();

    const formData = buildPluginFormData({ values: { name: 'Gate', picture }, imageSize: { width: 261, height: 430 } });

    expect(formData.get('image')).toBe(picture);
    expect(formData.get('imageWidth')).toBe('261');
    expect(formData.get('imageHeight')).toBe('430');
  });

  it('sends no copies nor size without a chosen picture', () => {
    const imageCopies = [{ field: 'imageCopy200', file: new File(['small'], '200.webp') }];

    const formData = buildPluginFormData({
      values: { name: 'Gate', picture: null }, imageCopies, imageSize: { width: 261, height: 430 }
    });

    expect(formData.has('image')).toBe(false);
    expect(formData.has('imageCopy200')).toBe(false);
    expect(formData.has('imageWidth')).toBe(false);
    expect(formData.has('imageHeight')).toBe(false);
  });

  it.each([
    ['no size', undefined],
    ['a null size', null],
    ['a width of 0', { width: 0, height: 430 }],
    ['a height with decimals', { width: 261, height: 430.5 }],
    ['a width as text', { width: '261', height: 430 }],
    ['a width alone', { width: 261 }],
    ['a size that is no object', '261x430']
  ])('sends the picture without a size with %s', (_case, imageSize) => {
    const formData = buildPluginFormData({ values: { name: 'Gate', picture: makePicture() }, imageSize });

    expect(formData.has('imageWidth')).toBe(false);
    expect(formData.has('imageHeight')).toBe(false);
  });

  it.each([
    ['copies that are not a list', 'copies'],
    ['null copies', null],
    ['copies without a file', [{ field: 'imageCopy200' }, { field: 'imageCopy400', file: 'x' }]],
    ['copies without a field name', [{ file: new File(['x'], 'x.webp') }, { field: ' ', file: new File(['x'], 'x.webp') }]],
    ['copies that are no objects', [null, 'imageCopy200', 42]]
  ])('sends the picture alone with %s', (_case, imageCopies) => {
    const picture = makePicture();

    const formData = buildPluginFormData({ values: { name: 'Gate', picture }, imageCopies });

    expect([...formData.keys()].filter(key => key.startsWith('image'))).toEqual(['image']);
  });

  it('sends no picture when none was chosen', () => {
    const formData = buildPluginFormData({ values: { name: 'Gate', picture: null } });

    expect(formData.has('image')).toBe(false);
  });

  it('sends each published fact, an empty one too', () => {
    const plugin = { ...AUTOFILTER, licence: ' MIT ', systems: { linux: ['lv2'], macos: [] } };
    const values = toFormValues({ plugin });

    expect(Object.fromEntries(buildPluginFormData({ values }).entries()))
      .toMatchObject({
        name: 'AutoFilter',
        officialUrl: '',
        systems: '{"linux":["lv2"],"macos":[]}',
        price: '',
        licence: 'MIT',
        package: ''
      });
  });

  it('sends empty fields and lists without parameters', () => {
    const fields = Object.fromEntries(buildPluginFormData().entries());

    expect(fields).toMatchObject({
      name: '',
      categories: '',
      author: '{"name":"","avatarUrl":""}',
      controlPorts: '[]',
      officialUrl: '',
      systems: '{}',
      price: '',
      licence: '',
      package: ''
    });
  });

  it.each([
    ['categories that are not a list', { categories: 'Filter' }, 'categories', ''],
    ['an author that is not an object', { authorName: 'MOD' }, 'author',
      '{"name":"MOD","avatarUrl":""}']
  ])('reads %s safely', (label, values, field, expected) => {
    expect(buildPluginFormData({ values, author: 'MOD Team' }).get(field)).toBe(expected);
  });
});

describe('buildChangedFormData', () => {
  const plugin = {
    ...AUTOFILTER,
    description: 'One\r\nTwo',
    officialUrl: 'https://caps.example',
    systems: { linux: ['lv2'], macos: [] },
    price: 'free',
    licence: 'MIT',
    package: 'caps'
  };
  const savedValues = toFormValues({ plugin });

  // Fields to send once the given values changed in the form of the plugin
  const readChanges = changedValues => Object.fromEntries(
    buildChangedFormData({ values: { ...savedValues, ...changedValues }, plugin }).entries()
  );

  it('gives no field when nothing changed', () => {
    expect(readChanges({})).toEqual({});
  });

  it.each([
    ['name', { name: 'Gate' }, { name: 'Gate' }],
    ['label', { label: 'Gate' }, { label: 'Gate' }],
    ['brand', { brand: 'C*' }, { brand: 'C*' }],
    ['version', { version: '2.0' }, { version: '2.0' }],
    ['uri', { uri: 'urn:gate' }, { uri: 'urn:gate' }],
    ['description', { description: 'One\n\nTwo' }, { description: 'One\n\nTwo' }],
    ['categories', { categories: ['Filter', 'Delay'] }, { categories: 'Filter, Delay' }],
    ['official page', { officialUrl: 'https://mod.example' }, { officialUrl: 'https://mod.example' }],
    ['price', { price: 'paid' }, { price: 'paid' }],
    ['licence', { licence: 'GPL' }, { licence: 'GPL' }],
    ['package', { package: 'caps-lv2' }, { package: 'caps-lv2' }]
  ])('gives the changed %s alone', (label, changedValues, expected) => {
    expect(readChanges(changedValues)).toEqual(expected);
  });

  it.each([
    ['licence', { licence: '' }, { licence: '' }],
    ['description', { description: ' ' }, { description: '' }],
    ['list of categories', { categories: [] }, { categories: '' }]
  ])('gives an emptied %s, for the API to clear it', (label, changedValues, expected) => {
    expect(readChanges(changedValues)).toEqual(expected);
  });

  it('gives the whole author when its name or the address of its picture changed', () => {
    const author = { name: 'MOD Team', avatarUrl: 'https://mod.example/a.png', homepage: 'https://moddevices.com' };
    const changes = readChanges({ authorAvatarUrl: author.avatarUrl });

    expect(Object.keys(changes)).toEqual(['author']);
    expect(JSON.parse(changes.author)).toEqual(author);
  });

  it('gives the whole list of controls when one changed', () => {
    const [mode, frequency] = savedValues.controlPorts;
    const changes = readChanges({ controlPorts: [mode, { ...frequency, max: '5000' }] });

    expect(Object.keys(changes)).toEqual(['controlPorts']);
    expect(JSON.parse(changes.controlPorts)).toEqual([
      AUTOFILTER.controlPorts[0],
      { ...AUTOFILTER.controlPorts[1], max: 5000 }
    ]);
  });

  it('gives a new picture alone, with its copies and its size', () => {
    const picture = makePicture();
    const copy = makePicture({ type: 'image/webp' });
    const formData = buildChangedFormData({
      values: { ...savedValues, picture },
      plugin,
      imageCopies: [{ field: 'imageCopy200', file: copy }],
      imageSize: { width: 261, height: 430 }
    });

    expect(Object.fromEntries(formData.entries())).toEqual({
      image: picture, imageCopy200: copy, imageWidth: '261', imageHeight: '430'
    });
  });

  it.each([
    ['blanks around a text', { brand: ' CAPS ' }],
    ['the line breaks that a text area gives', { description: 'One\nTwo' }]
  ])('reads %s as no change', (label, changedValues) => {
    expect(readChanges(changedValues)).toEqual({});
  });

  it('reads a plugin with missing or odd fields as unchanged', () => {
    const oddPlugin = {
      _id: 'odd', name: ' Odd ', brand: 42, categories: 'Filter', author: 'MOD', controlPorts: null, systems: []
    };
    const formData = buildChangedFormData({
      values: toFormValues({ plugin: oddPlugin }), plugin: oddPlugin
    });

    expect([...formData.keys()]).toEqual([]);
  });

  it('gives what was typed when there is no plugin to compare with', () => {
    const values = { name: 'Gate' };

    expect(Object.fromEntries(buildChangedFormData({ values }).entries()))
      .toMatchObject({ name: 'Gate' });
    expect([...buildChangedFormData().keys()]).toEqual([]);
  });
});

describe('toShownName', () => {
  it.each([
    [{ label: ' Overdrive ', name: 'MDA Overdrive' }, 'Overdrive'],
    [{ label: ' ', name: 'MDA Overdrive' }, 'MDA Overdrive'],
    [{ label: '', name: '' }, 'New plugin'],
    [{ label: 42, name: null }, 'New plugin'],
    [undefined, 'New plugin']
  ])('shows %o as %p', (values, expected) => {
    expect(toShownName(values)).toBe(expected);
  });
});

describe('toPreviewDetails', () => {
  it('gives the brand, the first category and the number of controls', () => {
    const values = toFormValues({ plugin: { ...AUTOFILTER, categories: ['Filter', 'Delay'] } });

    expect(toPreviewDetails(values))
      .toBe('CAPS, Filter, 2 controls');
  });

  it('says one control in the singular', () => {
    expect(toPreviewDetails({
      brand: 'MDA', categories: ['Distortion'], controlPorts: [VALID_PORT]
    }))
      .toBe('MDA, Distortion, 1 control');
  });

  it('stands in for a missing brand and category', () => {
    expect(toPreviewDetails({ brand: ' ', categories: [], controlPorts: [] }))
      .toBe('No brand yet, No category, 0 controls');
  });

  it('reads values of the wrong type without parameters', () => {
    expect(toPreviewDetails()).toBe('No brand yet, No category, 0 controls');
    expect(toPreviewDetails({ categories: 'Filter', controlPorts: 'ports' }))
      .toBe('No brand yet, No category, 0 controls');
  });
});

describe('toSaveStatus', () => {
  it.each([
    ['a save under way', { isSaving: true, isDirty: true }, 'Saving…'],
    ['problems after a try', { hasTried: true, problemCount: 3, isDirty: true },
      '3 problems to fix'],
    ['one problem after a try', { hasTried: true, problemCount: 1 }, '1 problem to fix'],
    ['problems before a try', { hasTried: false, problemCount: 3, isDirty: true },
      'You have unsaved changes.'],
    ['a changed form', { isDirty: true }, 'You have unsaved changes.'],
    ['an edited plugin up to date', { isNew: false }, 'Saved, everything is up to date.'],
    ['a new plugin untouched', { isNew: true }, 'Fields with * are required.']
  ])('tells %s', (label, params, expected) => {
    expect(toSaveStatus(params)).toBe(expected);
  });

  it('tells an edited plugin up to date without parameters', () => {
    expect(toSaveStatus()).toBe('Saved, everything is up to date.');
  });
});

describe('toSavedMessage', () => {
  it('tells a created plugin', () => {
    expect(toSavedMessage({ name: 'MDA Overdrive', isNew: true })).toBe('MDA Overdrive created');
  });

  it('tells saved changes', () => {
    expect(toSavedMessage({ name: 'AutoFilter' })).toBe('Changes to AutoFilter saved');
  });

  it.each(['', ' ', undefined, 7])('names a plugin without a name %p', name => {
    expect(toSavedMessage({ name })).toBe('Changes to New plugin saved');
  });
});

describe('toPortFieldId', () => {
  it('names a field of a control by the key of its row', () => {
    expect(toPortFieldId({ key: 3, field: 'default' })).toBe('port-3-default');
  });

  it('names the name field by default', () => {
    expect(toPortFieldId({ key: 0 })).toBe('port-0-name');
  });
});

describe('toPortProblemField', () => {
  it.each([
    ['a valid control', VALID_PORT, ''],
    ['a control without a name', { ...VALID_PORT, name: ' ' }, 'name'],
    ['a min that is not a number', { ...VALID_PORT, min: 'low' }, 'min'],
    ['a max that is empty', { ...VALID_PORT, max: '' }, 'max'],
    ['a min above the max', { ...VALID_PORT, min: '2' }, 'min'],
    ['a default out of range', { ...VALID_PORT, default: '3' }, 'default']
  ])('picks the field of %s', (label, port, field) => {
    expect(toPortProblemField({ port })).toBe(field);
  });

  it.each([
    ['the name of a valid control', VALID_PORT],
    ['the name before a value', { ...VALID_PORT, default: '3' }]
  ])('picks %s for a problem of another form', (label, port) => {
    expect(toPortProblemField({ port, error: 'Use 40 characters at most.' })).toBe('name');
  });

  it('picks the value that a given problem is about', () => {
    const port = { ...VALID_PORT, default: '3' };

    expect(toPortProblemField({ port, error: toPortError(port) })).toBe('default');
  });

  it('picks nothing when the given problem is empty', () => {
    expect(toPortProblemField({ port: { ...VALID_PORT, name: '' }, error: '' })).toBe('');
  });

  it('picks the name without a control', () => {
    expect(toPortProblemField()).toBe('name');
  });
});

describe('toFirstProblemId', () => {
  const ports = [
    { ...VALID_PORT, key: 4 },
    {
      ...VALID_PORT, key: 7, default: '9'
    }
  ];
  const noProblem = {
    name: '', brand: '', officialUrl: '', picture: '', controlPorts: ['', '']
  };
  const wrongDefault = toPortError(ports[1]);

  it.each([
    ['the name first', { ...noProblem, name: 'x', brand: 'x' }, 'plugin-name'],
    ['the brand before the controls', { ...noProblem, brand: 'x', controlPorts: ['', 'x'] },
      'plugin-brand'],
    ['the official page before the controls',
      { ...noProblem, officialUrl: 'x', controlPorts: ['', 'x'] }, 'plugin-official-page'],
    ['the field of the first control with a problem',
      { ...noProblem, controlPorts: ['', wrongDefault], picture: 'x' }, 'port-7-default'],
    ['the name of a control for another problem',
      { ...noProblem, controlPorts: ['Use 40 characters at most.', wrongDefault] }, 'port-4-name'],
    ['the label before the brand', { ...noProblem, label: 'x', brand: 'x' }, 'plugin-label'],
    ['the categories before the description', { ...noProblem, categories: 'x', description: 'x' },
      FIELD_IDS.categories],
    ['the author before the official page', { ...noProblem, authorName: 'x', officialUrl: 'x' },
      FIELD_IDS.authorName],
    ['the name of the download before the controls',
      { ...noProblem, package: 'x', controlPorts: ['x', ''] }, FIELD_IDS.package],
    ['the picture last', { ...noProblem, picture: 'x' }, 'plugin-picture'],
    ['nothing without a problem', noProblem, '']
  ])('focuses %s', (label, errors, id) => {
    expect(toFirstProblemId({ errors, values: { controlPorts: ports } })).toBe(id);
  });

  it('focuses nothing without parameters', () => {
    expect(toFirstProblemId()).toBe('');
  });
});

describe('toProblemSummary', () => {
  it.each([
    [1, '1 field needs a fix before saving.'],
    [3, '3 fields need a fix before saving.']
  ])('sums up %p problems', (count, expected) => {
    expect(toProblemSummary(count)).toBe(expected);
  });

  it.each([0, -1, 1.5, '2', undefined])('says nothing for %p', count => {
    expect(toProblemSummary(count)).toBe('');
  });
});

describe('toShownErrors', () => {
  const PICTURE = new File(['pdf'], 'pedal.pdf', { type: 'application/pdf' });
  const errors = {
    name: 'x', brand: 'y', officialUrl: 'v', picture: 'z', controlPorts: ['', 'w']
  };
  const NO_ERRORS = {
    ...Object.fromEntries(CHECKED_FIELDS.map(field => [field, ''])), picture: '', controlPorts: []
  };

  it('shows every problem once a save was tried', () => {
    expect(toShownErrors({ errors, hasTried: true })).toEqual({ ...NO_ERRORS, ...errors });
  });

  it('shows the problems that only a proposal has', () => {
    const proposalErrors = { ...NO_ERRORS, categories: 'x', description: 'y', licence: 'z' };

    expect(toShownErrors({ errors: proposalErrors, hasTried: true })).toEqual(proposalErrors);
    expect(toShownErrors({ errors: proposalErrors })).toEqual(NO_ERRORS);
  });

  it('shows only the problem of a chosen picture before', () => {
    expect(toShownErrors({ errors, picture: PICTURE })).toEqual({ ...NO_ERRORS, picture: 'z' });
  });

  it('hides the missing picture before a save is tried', () => {
    expect(toShownErrors({ errors }).picture).toBe('');
  });

  it('reads missing problems as none', () => {
    expect(toShownErrors({ errors: { name: 42, controlPorts: 'x' }, hasTried: true }))
      .toEqual(NO_ERRORS);
  });

  it('shows nothing without parameters', () => {
    expect(toShownErrors()).toEqual(NO_ERRORS);
  });
});

describe('toLeaveDescription', () => {
  it('tells that the changes to an edited plugin are lost', () => {
    expect(toLeaveDescription({ name: ' AutoFilter ' }))
      .toBe('Your changes to AutoFilter are lost if you leave.');
  });

  it('tells that a new plugin is not created yet', () => {
    expect(toLeaveDescription({ name: 'AutoFilter', isNew: true }))
      .toBe('The plugin is not created yet: what you typed is lost if you leave.');
  });

  it.each([undefined, '  ', 42])('names a plugin without a name %p as a new plugin', name => {
    expect(toLeaveDescription({ name })).toBe('Your changes to New plugin are lost if you leave.');
  });

  it('describes an edit without parameters', () => {
    expect(toLeaveDescription()).toBe('Your changes to New plugin are lost if you leave.');
  });
});
