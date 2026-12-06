// Utils
import {
  toCheckSummary, toQueueMeta, toQueueRows, toQueueTabs
} from './utils';

// Saturday 6 December 2026, mid-morning in the time zone of the tests
const NOW = new Date(2026, 11, 6, 10, 0);

// An ISO text of a local day of 2026, at noon
const onDay = ({ month, day }) => new Date(2026, month, day, 12).toISOString();

const LEA = {
  id: 'member-lea', name: 'Léa Martin', role: 'author', status: 'active'
};

const UPDATE = {
  id: 'proposal-1',
  kind: 'update',
  pluginId: 'lm-bitcrusher',
  fields: { description: 'Crushes bits.', controlPorts: [{ name: 'Bits' }, { name: 'Mix' }] },
  hasImage: false,
  status: 'pending',
  note: null,
  createdAt: onDay({ month: 11, day: 6 }),
  updatedAt: onDay({ month: 11, day: 6 }),
  decidedAt: null,
  author: LEA
};

const NEW_PLUGIN = {
  ...UPDATE,
  id: 'proposal-2',
  kind: 'new',
  pluginId: 'tb-fuzz',
  fields: { name: 'TB Fuzz', controlPorts: [{ name: 'Fuzz' }, { name: 'Tone' }, { name: 'Level' }] },
  hasImage: true,
  updatedAt: onDay({ month: 11, day: 3 }),
  author: { ...LEA, id: 'member-tom', name: 'Tom Becker', role: 'member' }
};

const BITCRUSHER = { _id: 'lm-bitcrusher', name: 'LM Bitcrusher', thumbnailUrl: 'https://cdn/bitcrusher.png' };

const PASSING_CHECKS = [{ id: 'controls', status: 'pass' }, { id: 'picture', status: 'none' }];

describe('toQueueTabs', () => {
  it('gives the four tabs with their counts, pending first', () => {
    expect(toQueueTabs({
      pending: 3, changes_requested: 1, approved: 12, rejected: 0
    })).toEqual([
      { status: 'pending', label: 'Pending', count: 3 },
      { status: 'changes_requested', label: 'Changes requested', count: 1 },
      { status: 'approved', label: 'Approved', count: 12 },
      { status: 'rejected', label: 'Rejected', count: 0 }
    ]);
  });

  it.each([null, undefined, {}, { pending: -2 }, { pending: '3' }, { pending: 1.5 }])('counts 0 for %j', (counts) => {
    expect(toQueueTabs(counts)[0].count).toBe(0);
  });
});

describe('toQueueMeta', () => {
  it('tells who sent an update, when, and what it changes', () => {
    expect(toQueueMeta({ submission: UPDATE, now: NOW })).toBe('By Léa Martin, today. Description and controls.');
  });

  it('counts the controls of a new plugin', () => {
    expect(toQueueMeta({ submission: NEW_PLUGIN, now: NOW })).toBe('By Tom Becker, 3 days ago. 3 controls.');
    expect(toQueueMeta({ submission: { ...NEW_PLUGIN, fields: { controlPorts: [{}] } }, now: NOW }))
      .toBe('By Tom Becker, 3 days ago. 1 control.');
    expect(toQueueMeta({ submission: { ...NEW_PLUGIN, fields: {} }, now: NOW })).toBe('By Tom Becker, 3 days ago. 0 controls.');
  });

  it('tells when the owner asked for changes', () => {
    const submission = { ...UPDATE, status: 'changes_requested', decidedAt: onDay({ month: 11, day: 4 }) };

    expect(toQueueMeta({ submission, now: NOW })).toBe('By Léa Martin. You asked for changes 2 days ago.');
  });

  it('tells the day of an approval', () => {
    const submission = { ...UPDATE, status: 'approved', decidedAt: onDay({ month: 10, day: 14 }) };

    expect(toQueueMeta({ submission, now: NOW })).toBe('By Léa Martin. Approved on 14 November.');
  });

  it('tells the day and the reason of a rejection, with one full stop', () => {
    const submission = {
      ...UPDATE, status: 'rejected', decidedAt: onDay({ month: 10, day: 20 }), note: ' Same as RingMod by MDA.. '
    };

    expect(toQueueMeta({ submission, now: NOW })).toBe('By Léa Martin. Rejected on 20 November: Same as RingMod by MDA.');
  });

  it('leaves out the dates it cannot read', () => {
    expect(toQueueMeta({ submission: { ...UPDATE, updatedAt: 'soon', fields: {} }, now: NOW })).toBe('By Léa Martin.');
    expect(toQueueMeta({ submission: { ...UPDATE, status: 'approved', decidedAt: null }, now: NOW }))
      .toBe('By Léa Martin. Approved.');
    expect(toQueueMeta({ submission: { ...UPDATE, status: 'rejected', decidedAt: null }, now: NOW }))
      .toBe('By Léa Martin. Rejected.');
    expect(toQueueMeta({ submission: { ...UPDATE, status: 'changes_requested', decidedAt: null }, now: NOW }))
      .toBe('By Léa Martin. You asked for changes.');
  });

  it('calls an author without a name a member', () => {
    expect(toQueueMeta({ submission: { ...NEW_PLUGIN, author: null }, now: NOW })).toBe('By A member, 3 days ago. 3 controls.');
  });

  it.each([undefined, null])('survives the proposal %j', (submission) => {
    expect(toQueueMeta({ submission, now: NOW })).toBe('By A member. 0 controls.');
  });
});

describe('toCheckSummary', () => {
  it('tells that every check of a pending proposal passes', () => {
    expect(toCheckSummary({ status: 'pending', checks: PASSING_CHECKS })).toEqual({ text: 'All checks pass', isFine: true });
  });

  it.each([
    [[{ status: 'fail' }], '1 check to look at'],
    [[{ status: 'fail' }, { status: 'pass' }, { status: 'fail' }], '2 checks to look at']
  ])('counts the failed checks of %j', (checks, text) => {
    expect(toCheckSummary({ status: 'pending', checks })).toEqual({ text, isFine: false });
  });

  it('tells that a proposal sent back waits for its author', () => {
    expect(toCheckSummary({ status: 'changes_requested', checks: [{ status: 'fail' }] }))
      .toEqual({ text: 'Waiting for the author', isFine: true });
  });

  it.each(['approved', 'rejected', undefined])('sums up nothing for the status %j', (status) => {
    expect(toCheckSummary({ status, checks: null })).toBeNull();
  });

  it('counts no failure without checks', () => {
    expect(toCheckSummary({ status: 'pending', checks: null })).toEqual({ text: 'All checks pass', isFine: true });
  });
});

describe('toQueueRows', () => {
  it('builds the row of a pending update, with the picture of the plugin on the site', () => {
    const [row] = toQueueRows({ items: [{ submission: UPDATE, plugin: BITCRUSHER, checks: PASSING_CHECKS }], now: NOW });

    expect(row).toEqual({
      id: 'proposal-1',
      title: 'Changes to LM Bitcrusher',
      kindLabel: 'Update',
      meta: 'By Léa Martin, today. Description and controls.',
      pictureUrl: 'https://cdn/bitcrusher.png',
      checks: { text: 'All checks pass', isFine: true },
      status: 'pending',
      statusLabel: 'Pending',
      statusTone: 'accent',
      link: { text: 'Review', to: '/review/proposal-1' }
    });
  });

  it('shows the proposed picture of a new plugin, which the API serves to the owner', () => {
    const [row] = toQueueRows({ items: [{ submission: NEW_PLUGIN, plugin: null, checks: [{ status: 'fail' }] }], now: NOW });

    expect(row).toMatchObject({
      title: 'TB Fuzz',
      kindLabel: 'New plugin',
      pictureUrl: 'http://localhost:8080/api/admin/submissions/proposal-2/image',
      checks: { text: '1 check to look at', isFine: false }
    });
  });

  it('links an answered proposal with a view link', () => {
    const submission = { ...UPDATE, status: 'approved', decidedAt: onDay({ month: 10, day: 14 }) };
    const [row] = toQueueRows({ items: [{ submission, plugin: BITCRUSHER, checks: null }], now: NOW });

    expect(row).toMatchObject({
      status: 'approved',
      statusLabel: 'Approved',
      statusTone: 'ok',
      checks: null,
      link: { text: 'View', to: '/review/proposal-1' }
    });
  });

  it('reads an unknown status as pending and an unknown kind as a new plugin', () => {
    const submission = { ...NEW_PLUGIN, status: 'toString', kind: 'constructor' };
    const [row] = toQueueRows({ items: [{ submission }], now: NOW });

    expect(row).toMatchObject({ status: 'pending', statusLabel: 'Pending', kindLabel: 'New plugin' });
  });

  it('leaves out the items without a proposal', () => {
    const rows = toQueueRows({
      items: [null, 3, {}, { submission: { id: '' } }, { submission: UPDATE, plugin: BITCRUSHER }],
      now: NOW
    });

    expect(rows.map(({ id }) => id)).toEqual(['proposal-1']);
  });

  it.each([undefined, null, 'rows', {}])('gives no row for %j', (items) => {
    expect(toQueueRows({ items, now: NOW })).toEqual([]);
  });
});
