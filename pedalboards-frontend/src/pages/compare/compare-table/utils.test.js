// Utils
import {
  buildCellClassName, buildRows, countControls, findMostControls
} from './utils';

const PORT = { name: 'Gain', min: 0, max: 1 };

const ABGATE = {
  _id: 'abgate',
  brand: 'Antanas',
  author: { name: 'Antanas Bruzas' },
  categories: ['Dynamics', 'Gate'],
  controlPorts: [PORT, PORT],
  version: '1:0.0-10',
  uri: 'http://hippie.lt/lv2/gate'
};
const DISTORTION = {
  _id: 'rkr-distortion',
  brand: 'Rakarrack',
  author: { name: 'Rakarrack Team' },
  categories: ['Distortion'],
  controlPorts: [PORT, PORT, PORT],
  version: '1:0.0-5',
  uri: 'http://rakarrack.sourceforge.net/effects.html#dist'
};

/** Gives the cells of a row of the rows, by its key. */
const cellsOf = (rows, key) => rows.find(row => row.key === key).cells;

describe('countControls', () => {
  it('counts the control ports', () => {
    expect(countControls([PORT, PORT, PORT])).toBe(3);
  });

  it('skips the entries that are not ports', () => {
    expect(countControls([PORT, null, 42, 'Gain', PORT])).toBe(2);
  });

  it.each([undefined, null, {}, 'ports'])('counts no control for %j', (controlPorts) => {
    expect(countControls(controlPorts)).toBe(0);
  });
});

describe('findMostControls', () => {
  it('finds the most controls', () => {
    expect(findMostControls([6, 8, 13, 5])).toBe(13);
  });

  it('keeps it when several plugins share it', () => {
    expect(findMostControls([13, 8, 13])).toBe(13);
  });

  it.each([
    ['one plugin', [6]],
    ['no plugin', []],
    ['plugins with the same number', [6, 6, 6]]
  ])('highlights nothing for %s', (_case, counts) => {
    expect(findMostControls(counts)).toBeNull();
  });
});

describe('buildRows', () => {
  it('gives the rows in their order, one cell per plugin', () => {
    const rows = buildRows([ABGATE, DISTORTION]);

    expect(rows.map(row => row.label)).toEqual(['Brand', 'Author', 'Category', 'Controls', 'Version', 'Identifier']);
    expect(rows.map(row => row.cells.map(cell => cell.text))).toEqual([
      ['Antanas', 'Rakarrack'],
      ['Antanas Bruzas', 'Rakarrack Team'],
      ['Dynamics, Gate', 'Distortion'],
      ['2', '3'],
      ['v1:0.0-10', 'v1:0.0-5'],
      ['http://hippie.lt/lv2/gate', 'http://rakarrack.sourceforge.net/effects.html#dist']
    ]);
  });

  it('sets the version and the identifier as code', () => {
    const rows = buildRows([ABGATE]);

    expect(rows.filter(row => row.isCode).map(row => row.key)).toEqual(['version', 'identifier']);
  });

  it('highlights the most controls only', () => {
    const rows = buildRows([ABGATE, DISTORTION]);

    expect(cellsOf(rows, 'controls').map(cell => cell.isMost)).toEqual([false, true]);
    expect(cellsOf(rows, 'brand').some(cell => cell.isMost)).toBe(false);
  });

  it('highlights nothing for a single plugin', () => {
    expect(cellsOf(buildRows([DISTORTION]), 'controls')[0].isMost).toBe(false);
  });

  it('keys each cell by the id of its plugin', () => {
    expect(cellsOf(buildRows([ABGATE, DISTORTION]), 'author').map(cell => cell.id)).toEqual(['abgate', 'rkr-distortion']);
  });

  it('gives null for the values that a plugin lacks, and no control', () => {
    const rows = buildRows([{
      _id: 'bare', brand: '  ', author: null, categories: [''], controlPorts: 'none', version: 7
    }]);

    expect(rows.map(row => row.cells[0].text)).toEqual([null, null, null, '0', null, null]);
  });

  it('trims the values of the API', () => {
    expect(cellsOf(buildRows([{ ...ABGATE, brand: ' Antanas ', version: ' 2 ' }]), 'version')[0].text).toBe('v2');
  });

  it('gives no cell without plugins', () => {
    expect(buildRows([]).every(row => row.cells.length === 0)).toBe(true);
  });
});

describe('buildCellClassName', () => {
  it('gives the class of the row alone', () => {
    expect(buildCellClassName({ rowKey: 'brand' })).toBe('compare-table-brand');
  });

  it('adds the monospace font of an identifier', () => {
    expect(buildCellClassName({ rowKey: 'version', isCode: true })).toBe('compare-table-version compare-table-code');
  });

  it('adds the amber of the most controls', () => {
    expect(buildCellClassName({ rowKey: 'controls', isMost: true })).toBe('compare-table-controls is-most');
  });
});
