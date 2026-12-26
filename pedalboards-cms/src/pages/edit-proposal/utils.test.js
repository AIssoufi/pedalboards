// Utils
import { findOpenProposal } from './utils';

const TAPE_ECHO = {
  _id: 'lm-tape-echo', name: 'LM Tape Echo', brand: 'LM Audio', description: 'A tape delay.', screenshotUrl: 'https://cdn/tape-echo.png'
};
const UPDATE = {
  id: 'proposal-1',
  kind: 'update',
  pluginId: 'lm-tape-echo',
  fields: { description: 'A tape delay with wow.' },
  hasImage: false,
  status: 'changes_requested'
};
const NEW_PLUGIN = {
  id: 'proposal-2',
  kind: 'new',
  pluginId: 'lm-octaver',
  fields: { name: 'LM Octaver', brand: 'LM Audio' },
  hasImage: true,
  status: 'pending'
};

describe('findOpenProposal', () => {
  it('starts an update from the live plugin, with the proposed changes over it', () => {
    expect(findOpenProposal({ plugins: [TAPE_ECHO], submissions: [UPDATE], id: 'proposal-1' })).toEqual({
      submission: UPDATE,
      plugin: { ...TAPE_ECHO, description: 'A tape delay with wow.' },
      livePlugin: TAPE_ECHO,
      pictureUrl: 'https://cdn/tape-echo.png'
    });
  });

  it('starts an update sent without the published facts from the ones of the site', () => {
    const facts = {
      officialUrl: 'https://lm-audio.example', systems: { linux: ['lv2'] }, price: 'free', licence: 'MIT', package: null
    };

    expect(findOpenProposal({ plugins: [{ ...TAPE_ECHO, ...facts }], submissions: [UPDATE], id: 'proposal-1' }).plugin)
      .toMatchObject(facts);
  });

  it('starts an update that removes a fact without it', () => {
    const submission = { ...UPDATE, fields: { licence: null } };

    expect(findOpenProposal({ plugins: [{ ...TAPE_ECHO, licence: 'MIT' }], submissions: [submission], id: 'proposal-1' }).plugin.licence)
      .toBeNull();
  });

  it('starts a new plugin from its proposed fields and picture', () => {
    const found = findOpenProposal({ plugins: [], submissions: [NEW_PLUGIN], id: 'proposal-2' });

    expect(found.plugin).toEqual({ name: 'LM Octaver', brand: 'LM Audio' });
    expect(found.livePlugin).toBeNull();
    expect(found.pictureUrl).toMatch(/\/api\/me\/submissions\/proposal-2\/image$/);
  });

  it('shows the proposed picture of an update', () => {
    const found = findOpenProposal({ plugins: [TAPE_ECHO], submissions: [{ ...UPDATE, hasImage: true }], id: 'proposal-1' });

    expect(found.pictureUrl).toMatch(/proposal-1\/image$/);
  });

  it('starts from no fields when the proposal has none', () => {
    const found = findOpenProposal({ plugins: [], submissions: [{ ...NEW_PLUGIN, fields: 'x', hasImage: false }], id: 'proposal-2' });

    expect(found).toMatchObject({ plugin: {}, pictureUrl: '' });
  });

  it.each([
    ['a rejected proposal', { submissions: [{ ...NEW_PLUGIN, status: 'rejected' }], id: 'proposal-2' }],
    ['an approved proposal', { submissions: [{ ...NEW_PLUGIN, status: 'approved' }], id: 'proposal-2' }],
    ['another id', { submissions: [NEW_PLUGIN], id: 'proposal-3' }],
    ['an update whose plugin is gone', { plugins: [], submissions: [UPDATE], id: 'proposal-1' }],
    ['no lists', { id: 'proposal-1' }],
    ['lists of other values', { plugins: 'x', submissions: [null, 'proposal-1'], id: 'proposal-1' }]
  ])('finds nothing for %s', (title, params) => {
    expect(findOpenProposal(params)).toBeNull();
  });
});
