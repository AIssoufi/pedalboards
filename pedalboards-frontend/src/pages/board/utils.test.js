// Utils
import {
  buildBoardExport,
  buildChainSummary,
  buildMissingNote,
  matchesRackFilter,
  toBoardFileName
} from './utils';

const ABGATE = {
  _id: 'abgate', label: 'abGate', brand: 'Antanas', categories: ['Gate'], uri: 'http://hippie.lt/lv2/gate'
};
const DISTORTION = {
  _id: 'rkr-distortion', label: 'Distortion', brand: 'Rakarrack', categories: ['Distortion'], uri: ''
};

const slot = ({ plugin, isOn = true }) => ({ id: plugin._id, isOn, plugin });

describe('buildChainSummary', () => {
  it.each([
    ['no pedal', [], 'No pedal in the chain yet'],
    ['one pedal on', [{ id: 'abgate', isOn: true }], '1 pedal in the chain, all active'],
    ['pedals on', [{ id: 'abgate', isOn: true }, { id: 'rkr-distortion', isOn: true }], '2 pedals in the chain, all active'],
    ['a bypassed pedal', [{ id: 'abgate', isOn: true }, { id: 'rkr-distortion', isOn: false }], '2 pedals in the chain, 1 bypassed'],
    ['only bypassed pedals', [{ id: 'abgate', isOn: false }], '1 pedal in the chain, 1 bypassed']
  ])('counts %s', (_case, pedals, text) => {
    expect(buildChainSummary(pedals)).toBe(text);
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
