// Utils
import { buildIncompleteText, findAwaitedIds, toInstallLines } from './utils';

const WAH = { _id: 'wah', label: 'Wah', package: 'Guitarix' };
const GATE = { _id: 'gate', label: 'Gate', package: null };
const DELAY = { _id: 'delay', label: 'Delay', package: 'Guitarix' };
const FILTER = { _id: 'filter', label: 'Filter', package: 'CAPS' };
const PLUGINS = [FILTER, DELAY, GATE, WAH];

/**
 * Lists the ids of the lines of a chain, whose plugins are all known unless told otherwise.
 *
 * @param {Object} params
 * @param {Array<string>} params.ids - Ids of the chain.
 * @param {Array<Object>} [params.plugins] - Plugins that the API gave.
 * @param {Array<string>} [params.missingIds] - Ids that the API does not know.
 * @returns {Array<string>} The ids, in the order of the lines.
 */
const getLineIds = ({ ids, plugins = PLUGINS, missingIds = [] }) => (
  toInstallLines({ ids, plugins, missingIds }).map(({ id }) => id)
);

describe('toInstallLines', () => {
  it('gives one line per plugin, in the order of the chain and not of the answer', () => {
    expect(getLineIds({ ids: ['gate', 'filter', 'wah'] })).toEqual(['gate', 'filter', 'wah']);
  });

  it('puts the plugins of a download side by side, at the place of the first one', () => {
    const lines = toInstallLines({ ids: ['wah', 'gate', 'delay', 'filter'], plugins: PLUGINS, missingIds: [] });

    expect(lines).toEqual([
      { id: 'wah', plugin: WAH, packageName: 'Guitarix', packageCount: 2, isPackageStart: true, isPackageEnd: false },
      { id: 'delay', plugin: DELAY, packageName: 'Guitarix', packageCount: 2, isPackageStart: false, isPackageEnd: true },
      { id: 'gate', plugin: GATE, packageName: null, packageCount: 1, isPackageStart: true, isPackageEnd: true },
      { id: 'filter', plugin: FILTER, packageName: 'CAPS', packageCount: 1, isPackageStart: true, isPackageEnd: true }
    ]);
  });

  it('takes a name of download with spaces around for the same one', () => {
    const plugins = [WAH, { ...DELAY, package: '  Guitarix ' }];

    expect(toInstallLines({ ids: ['wah', 'delay'], plugins, missingIds: [] }).map(({ packageCount }) => packageCount))
      .toEqual([2, 2]);
  });

  it.each([
    ['missing', undefined], ['null', null], ['empty', ''], ['blank', '   '], ['a number', 12], ['a list', ['Guitarix']]
  ])('keeps apart two plugins whose download is %s', (description, packageName) => {
    const plugins = [{ ...WAH, package: packageName }, { ...DELAY, package: packageName }];
    const lines = toInstallLines({ ids: ['wah', 'delay'], plugins, missingIds: [] });

    expect(lines.map(line => [line.packageName, line.packageCount])).toEqual([[null, 1], [null, 1]]);
  });

  it('keeps apart a plugin and a download of the same name', () => {
    const plugins = [{ _id: 'CAPS', package: null }, FILTER];

    expect(toInstallLines({ ids: ['CAPS', 'filter'], plugins, missingIds: [] }).map(({ packageCount }) => packageCount))
      .toEqual([1, 1]);
  });

  it('gives one line to a plugin that the chain uses twice', () => {
    const lines = toInstallLines({ ids: ['wah', 'gate', 'wah'], plugins: PLUGINS, missingIds: [] });

    expect(lines.map(({ id, packageCount }) => [id, packageCount])).toEqual([['wah', 1], ['gate', 1]]);
  });

  it('keeps the line of a pedal that the catalogue does not have, at its place', () => {
    const lines = toInstallLines({ ids: ['gate', 'gone', 'wah'], plugins: PLUGINS, missingIds: ['gone'] });

    expect(lines.map(({ id }) => id)).toEqual(['gate', 'gone', 'wah']);
    expect(lines[1]).toEqual({
      id: 'gone', plugin: null, packageName: null, packageCount: 1, isPackageStart: true, isPackageEnd: true
    });
  });

  it('gives no line yet to a pedal still awaited', () => {
    expect(getLineIds({ ids: ['wah', 'gate'], plugins: [WAH] })).toEqual(['wah']);
  });

  it('leaves out the plugins that the chain no longer has', () => {
    expect(getLineIds({ ids: ['gate'], missingIds: ['gone'] })).toEqual(['gate']);
  });

  it('gives no line for an empty chain', () => {
    expect(getLineIds({ ids: [] })).toEqual([]);
  });
});

describe('findAwaitedIds', () => {
  it('lists the pedals without a plugin nor a known absence, each once, in the order of the chain', () => {
    expect(findAwaitedIds({
      ids: ['filter', 'wah', 'gone', 'gate', 'filter'], plugins: [WAH], missingIds: ['gone']
    })).toEqual(['filter', 'gate']);
  });

  it('lists nothing when every pedal has its answer, or for an empty chain', () => {
    expect(findAwaitedIds({ ids: ['wah', 'gone'], plugins: PLUGINS, missingIds: ['gone'] })).toEqual([]);
    expect(findAwaitedIds({ ids: [], plugins: PLUGINS, missingIds: ['gone'] })).toEqual([]);
  });
});

describe('buildIncompleteText', () => {
  const NAMES = { wah: ' Wah ', gate: 'Gate', blank: '  ', wrong: 42 };

  it('names the only pedal that failed to load', () => {
    expect(buildIncompleteText({ ids: ['wah'], names: NAMES }))
      .toBe('This list is not complete: Wah could not be loaded.');
  });

  it.each(['unknown', 'blank', 'wrong', 'constructor'])('counts it without a name to show (%s)', (id) => {
    expect(buildIncompleteText({ ids: [id], names: NAMES }))
      .toBe('This list is not complete: 1 pedal could not be loaded.');
  });

  it('counts several pedals, even those it could name', () => {
    expect(buildIncompleteText({ ids: ['wah', 'gate'], names: NAMES }))
      .toBe('This list is not complete: 2 pedals could not be loaded.');
  });
});
