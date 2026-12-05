// Utils
import {
  buildBoardExport,
  buildChainSummary,
  buildMissingNote,
  formatPosition,
  matchesRackFilter,
  toBoardFileName,
  toChainSlots
} from './utils';

const ABGATE = {
  _id: 'abgate', label: 'abGate', brand: 'Antanas', categories: ['Gate'], uri: 'http://hippie.lt/lv2/gate'
};
const DISTORTION = {
  _id: 'rkr-distortion', label: 'Distortion', brand: 'Rakarrack', categories: ['Distortion'], uri: ''
};

const slot = ({ plugin, isOn = true }) => ({ id: plugin._id, isOn, plugin });

describe('toChainSlots', () => {
  it('pairs each pedal with its plugin, in the order of the chain', () => {
    const pedals = [{ id: 'rkr-distortion', isOn: false }, { id: 'abgate', isOn: true }];

    expect(toChainSlots({ pedals, plugins: [ABGATE, DISTORTION] })).toEqual([
      { id: 'rkr-distortion', isOn: false, plugin: DISTORTION },
      { id: 'abgate', isOn: true, plugin: ABGATE }
    ]);
  });

  it('leaves out the pedals whose plugin the API has not given', () => {
    const pedals = [{ id: 'abgate', isOn: true }, { id: 'nope', isOn: true }];

    expect(toChainSlots({ pedals, plugins: [ABGATE] }).map(({ id }) => id)).toEqual(['abgate']);
  });

  it('gives no slot for an empty chain', () => {
    expect(toChainSlots({ pedals: [], plugins: [ABGATE] })).toEqual([]);
  });
});

describe('formatPosition', () => {
  it.each([[0, '01'], [8, '09'], [9, '10'], [99, '100']])('numbers the pedal at index %i as %s', (index, text) => {
    expect(formatPosition(index)).toBe(text);
  });
});

describe('buildChainSummary', () => {
  it.each([
    ['no pedal', [], 'No pedal in the chain yet'],
    ['one pedal on', [slot({ plugin: ABGATE })], '1 pedal in the chain, all active'],
    ['pedals on', [slot({ plugin: ABGATE }), slot({ plugin: DISTORTION })], '2 pedals in the chain, all active'],
    ['a bypassed pedal', [slot({ plugin: ABGATE }), slot({ plugin: DISTORTION, isOn: false })], '2 pedals in the chain, 1 bypassed'],
    ['only bypassed pedals', [slot({ plugin: ABGATE, isOn: false })], '1 pedal in the chain, 1 bypassed']
  ])('counts %s', (_case, slots, text) => {
    expect(buildChainSummary(slots)).toBe(text);
  });
});

describe('buildMissingNote', () => {
  it.each([
    [{ count: 1, isShared: false }, '1 pedal of your board is no longer in the catalogue.'],
    [{ count: 2, isShared: false }, '2 pedals of your board are no longer in the catalogue.'],
    [{ count: 1, isShared: true }, '1 pedal of this link is not in the catalogue.'],
    [{ count: 3, isShared: true }, '3 pedals of this link are not in the catalogue.']
  ])('notes %j', (params, text) => {
    expect(buildMissingNote(params)).toBe(text);
  });
});

describe('toBoardFileName', () => {
  it.each([
    ['Funky wah rig', 'funky-wah-rig.json'],
    ['  Rig #2 (live)!  ', 'rig-2-live.json'],
    ['Crème brûlée', 'creme-brulee.json'],
    ['', 'my-pedalboard.json'],
    ['!!!', 'pedalboard.json'],
    ['日本', 'pedalboard.json'],
    [null, 'my-pedalboard.json']
  ])('names the file of %j %s', (name, fileName) => {
    expect(toBoardFileName(name)).toBe(fileName);
  });
});

describe('buildBoardExport', () => {
  it('writes the name and the chain in order, with the identifiers and the states', () => {
    const json = buildBoardExport({ name: ' Funky wah rig ', slots: [slot({ plugin: ABGATE }), slot({ plugin: DISTORTION, isOn: false })] });

    expect(JSON.parse(json)).toEqual({
      name: 'Funky wah rig',
      chain: [
        {
          position: 1, plugin: 'abgate', uri: 'http://hippie.lt/lv2/gate', enabled: true
        },
        { position: 2, plugin: 'rkr-distortion', enabled: false }
      ]
    });
  });

  it('indents the JSON so that it reads in the dialog', () => {
    expect(buildBoardExport({ name: 'Rig', slots: [] })).toBe('{\n  "name": "Rig",\n  "chain": []\n}');
  });

  it('names a board with a blank name by the default one', () => {
    expect(JSON.parse(buildBoardExport({ name: '', slots: [] })).name).toBe('My pedalboard');
  });
});

describe('matchesRackFilter', () => {
  it.each([
    ['the title', 'abga'],
    ['the brand', 'ANTANAS'],
    ['a category', 'gate'],
    ['a text with spaces around it', '  abGate ']
  ])('matches %s', (_case, text) => {
    expect(matchesRackFilter({ plugin: ABGATE, text })).toBe(true);
  });

  it('matches no plugin for a text that none of its fields holds', () => {
    expect(matchesRackFilter({ plugin: ABGATE, text: 'reverb' })).toBe(false);
  });

  it.each([[''], ['   '], [undefined]])('matches every plugin for the filter %j', (text) => {
    expect(matchesRackFilter({ plugin: ABGATE, text })).toBe(true);
  });

  it('reads a plugin without fields as matching nothing', () => {
    expect(matchesRackFilter({ plugin: {}, text: 'gate' })).toBe(false);
    expect(matchesRackFilter({ plugin: null, text: 'gate' })).toBe(false);
  });
});
