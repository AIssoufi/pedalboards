// Utils
import { joinWords, toChangeSummary, toPluginCards } from './utils';

// Saturday 6 December 2026, mid-morning in the time zone of the tests
const NOW = new Date(2026, 11, 6, 10, 0);

// An ISO text of a local day of 2026, at noon
const onDay = ({ month, day }) => new Date(2026, month, day, 12).toISOString();

const BITCRUSHER = {
  _id: 'lm-bitcrusher', name: 'LM Bitcrusher', screenshotUrl: 'https://example.com/bitcrusher.png', liveSince: onDay({ month: 10, day: 14 })
};
const TAPE_ECHO = {
  _id: 'lm-tape-echo', name: 'lm-tape-echo', label: 'LM Tape Echo', screenshotUrl: '', liveSince: onDay({ month: 10, day: 3 })
};

const TAPE_ECHO_UPDATE = {
  id: 'proposal-1',
  kind: 'update',
  pluginId: 'lm-tape-echo',
  fields: { description: 'Wow and flutter', controlPorts: [] },
  hasImage: false,
  status: 'changes_requested',
  note: '  Please explain what Wow and Flutter do.  ',
  updatedAt: onDay({ month: 11, day: 4 }),
  decidedAt: onDay({ month: 11, day: 5 })
};
const OCTAVER = {
  id: 'proposal-2',
  kind: 'new',
  pluginId: 'lm-octaver',
  fields: { name: 'LM Octaver', brand: 'LM Audio' },
  hasImage: true,
  status: 'pending',
  note: null,
  updatedAt: onDay({ month: 11, day: 5 }),
  decidedAt: null
};
const RING = {
  id: 'proposal-3',
  kind: 'new',
  pluginId: 'lm-ring',
  fields: { name: 'LM Ring' },
  hasImage: true,
  status: 'rejected',
  note: 'It does the same as RingMod by MDA.',
  updatedAt: onDay({ month: 10, day: 18 }),
  decidedAt: onDay({ month: 10, day: 20 })
};

describe('joinWords', () => {
  it.each([
    [[], ''],
    [['name'], 'name'],
    [['name', 'brand'], 'name and brand'],
    [['name', 'brand', 'controls'], 'name, brand and controls']
  ])('joins %j as %j', (words, text) => {
    expect(joinWords(words)).toBe(text);
  });
});

describe('toChangeSummary', () => {
  it('names the changed fields, then the picture', () => {
    expect(toChangeSummary({ fields: { uri: 'urn:x', categories: [] }, hasImage: true }))
      .toBe('LV2 identifier, categories and picture');
  });

  it.each([
    [{ fields: { unknown: 1 } }, ''],
    [{ fields: null, hasImage: true }, 'picture'],
    [{ fields: ['name'] }, ''],
    [undefined, '']
  ])('leaves out what it cannot name in %j', (submission, text) => {
    expect(toChangeSummary(submission)).toBe(text);
  });
});

describe('toPluginCards', () => {
  it('shows a live plugin with its date and a way to propose changes', () => {
    const [card] = toPluginCards({ plugins: [BITCRUSHER], submissions: [], now: NOW });

    expect(card).toEqual({
      key: 'lm-bitcrusher',
      name: 'LM Bitcrusher',
      pictureUrl: 'https://example.com/bitcrusher.png',
      status: 'live',
      meta: 'Live since 14 November.',
      note: '',
      sitePluginId: 'lm-bitcrusher',
      action: { text: 'Propose changes', to: '/my-plugins/lm-bitcrusher/changes', isPrimary: false },
      withdrawal: null
    });
  });

  it('shows the open update of a live plugin on its card, with the note of the owner', () => {
    const [card] = toPluginCards({ plugins: [TAPE_ECHO], submissions: [TAPE_ECHO_UPDATE], now: NOW });

    expect(card).toMatchObject({
      key: 'lm-tape-echo',
      name: 'LM Tape Echo',
      status: 'changes',
      meta: 'Live since 3 November. Update sent 2 days ago: description and controls.',
      note: 'Please explain what Wow and Flutter do.',
      sitePluginId: 'lm-tape-echo',
      action: { text: 'Fix and send again', to: '/my-plugins/proposals/proposal-1', isPrimary: true },
      withdrawal: {
        id: 'proposal-1', name: 'LM Tape Echo', isRejected: false, text: 'Withdraw'
      }
    });
  });

  it('lets the member see an update in review', () => {
    const update = { ...TAPE_ECHO_UPDATE, status: 'pending', fields: {}, note: null };
    const [card] = toPluginCards({ plugins: [TAPE_ECHO], submissions: [update], now: NOW });

    expect(card).toMatchObject({
      status: 'review',
      meta: 'Live since 3 November. Update sent 2 days ago.',
      note: '',
      action: { text: 'View the proposal', isPrimary: false }
    });
  });

  it('shows a new plugin in review with its proposed picture', () => {
    const [card] = toPluginCards({ plugins: [], submissions: [OCTAVER], now: NOW });

    expect(card).toMatchObject({
      key: 'proposal-2',
      name: 'LM Octaver',
      pictureUrl: expect.stringMatching(/\/api\/me\/submissions\/proposal-2\/image$/),
      status: 'review',
      meta: 'New plugin, sent yesterday.',
      sitePluginId: '',
      action: { text: 'View the proposal', to: '/my-plugins/proposals/proposal-2' },
      withdrawal: { text: 'Withdraw', isRejected: false }
    });
  });

  it('lets the member delete a rejected proposal, which has no other action', () => {
    const [card] = toPluginCards({ plugins: [], submissions: [RING], now: NOW });

    expect(card).toMatchObject({
      status: 'rejected',
      meta: 'New plugin, answered on 20 November.',
      note: 'It does the same as RingMod by MDA.',
      action: null,
      withdrawal: {
        id: 'proposal-3', name: 'LM Ring', isRejected: true, text: 'Delete the proposal'
      }
    });
  });

  it('gives a rejected update a card of its own, beside its live plugin', () => {
    const rejected = { ...TAPE_ECHO_UPDATE, status: 'rejected', fields: { brand: 'LM' } };
    const cards = toPluginCards({ plugins: [TAPE_ECHO], submissions: [rejected], now: NOW });

    expect(cards.map(card => [card.key, card.status])).toEqual([['lm-tape-echo', 'live'], ['proposal-1', 'rejected']]);
    expect(cards[1]).toMatchObject({
      name: 'LM Tape Echo',
      meta: 'Update of the brand, answered yesterday.',
      sitePluginId: 'lm-tape-echo',
      pictureUrl: ''
    });
  });

  it('shows an update whose plugin the member no longer has on a card of its own', () => {
    const [card] = toPluginCards({ plugins: [], submissions: [{ ...TAPE_ECHO_UPDATE, fields: {} }], now: NOW });

    expect(card).toMatchObject({
      key: 'proposal-1', name: 'lm-tape-echo', meta: 'Update, sent 2 days ago.', sitePluginId: ''
    });
  });

  it('puts the cards that wait for the member first, the rejected ones last', () => {
    const cards = toPluginCards({
      plugins: [BITCRUSHER, TAPE_ECHO], submissions: [RING, OCTAVER, TAPE_ECHO_UPDATE], now: NOW
    });

    expect(cards.map(card => card.name)).toEqual(['LM Tape Echo', 'LM Octaver', 'LM Bitcrusher', 'LM Ring']);
  });

  it('tells a plugin without a date of approval that it is live', () => {
    const [card] = toPluginCards({ plugins: [{ ...BITCRUSHER, liveSince: null }], submissions: [], now: NOW });

    expect(card.meta).toBe('Live on the site.');
  });

  it.each([
    ['no lists', undefined, undefined],
    ['lists of other values', [null, 'x', { name: 'No id' }], [null, { id: 'p', status: 'approved' }, { status: 'pending' }]]
  ])('makes no card from %s', (title, plugins, submissions) => {
    expect(toPluginCards({ plugins, submissions, now: NOW })).toEqual([]);
  });

  it('counts from the current time by default', () => {
    expect(toPluginCards({ plugins: [BITCRUSHER], submissions: [] })).toHaveLength(1);
  });
});
