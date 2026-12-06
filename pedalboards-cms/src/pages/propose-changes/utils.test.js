// Utils
import { findChangesTarget } from './utils';

const TAPE_ECHO = { _id: 'lm-tape-echo', name: 'LM Tape Echo' };
const OPEN_UPDATE = {
  id: 'proposal-1', kind: 'update', pluginId: 'lm-tape-echo', status: 'changes_requested'
};

describe('findChangesTarget', () => {
  it('finds the plugin of the member', () => {
    expect(findChangesTarget({ plugins: [TAPE_ECHO], submissions: [], id: 'lm-tape-echo' }))
      .toEqual({ plugin: TAPE_ECHO, openUpdateId: '' });
  });

  it('finds its open update', () => {
    expect(findChangesTarget({ plugins: [TAPE_ECHO], submissions: [OPEN_UPDATE], id: 'lm-tape-echo' }).openUpdateId)
      .toBe('proposal-1');
  });

  it.each([
    ['a rejected update', { ...OPEN_UPDATE, status: 'rejected' }],
    ['a new plugin of the same id', { ...OPEN_UPDATE, kind: 'new' }],
    ['the update of another plugin', { ...OPEN_UPDATE, pluginId: 'lm-ring' }],
    ['an update without an id', { ...OPEN_UPDATE, id: undefined }]
  ])('ignores %s', (title, submission) => {
    expect(findChangesTarget({ plugins: [TAPE_ECHO], submissions: [submission], id: 'lm-tape-echo' }).openUpdateId).toBe('');
  });

  it.each([
    ['another plugin', { plugins: [TAPE_ECHO], id: 'lm-ring' }],
    ['no lists', { id: 'lm-tape-echo' }],
    ['lists of other values', { plugins: [null, 'lm-tape-echo'], submissions: 'x', id: 'lm-tape-echo' }]
  ])('finds no plugin for %s', (title, params) => {
    expect(findChangesTarget(params)).toEqual({ plugin: null, openUpdateId: '' });
  });
});
