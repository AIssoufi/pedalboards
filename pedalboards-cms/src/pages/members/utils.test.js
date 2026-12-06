// Utils
import {
  formatJoined, toCountText, toMemberRow, toMemberRows
} from './utils';

// An ISO text of a local day, at noon
const onDay = ({ year = 2026, month, day }) => new Date(year, month, day, 12).toISOString();

const LEA = {
  id: 'member-lea',
  name: 'Léa Martin',
  email: 'lea.martin@example.com',
  role: 'author',
  status: 'active',
  createdAt: onDay({ month: 10, day: 3 }),
  boardCount: 4,
  pluginCount: 2
};

describe('formatJoined', () => {
  it.each([
    [onDay({ month: 9, day: 1 }), 'Oct 2026'],
    [onDay({ month: 8, day: 30 }), 'Sep 2026'],
    [onDay({ year: 2025, month: 0, day: 5 }), 'Jan 2025']
  ])('writes the month of %s', (date, text) => {
    expect(formatJoined(date)).toBe(text);
  });

  it.each([null, undefined, '', 'soon', 42])('writes nothing for %j', (date) => {
    expect(formatJoined(date)).toBe('');
  });
});

describe('toMemberRow', () => {
  it('builds the row of an author, who can lose the role or be suspended', () => {
    expect(toMemberRow(LEA)).toEqual({
      id: 'member-lea',
      name: 'Léa Martin',
      initials: 'LM',
      detail: 'lea.martin@example.com, joined Nov 2026',
      roleText: 'Plugin author',
      boardCount: 4,
      pluginCount: 2,
      statusPill: { label: 'Active', tone: 'ok' },
      isOwner: false,
      roleAction: { text: 'Remove author role', change: { role: 'member' }, toast: 'Léa Martin is a member again' },
      statusAction: {
        text: 'Suspend',
        change: { status: 'suspended' },
        toast: 'Léa Martin is suspended. They get an email with your reason.',
        isDanger: true,
        needsReason: true
      }
    });
  });

  it('offers to make a member an author, and to restore a suspended one', () => {
    const row = toMemberRow({
      ...LEA, name: 'Nadia K.', role: 'member', status: 'suspended'
    });

    expect(row.statusPill).toEqual({ label: 'Suspended', tone: 'danger' });
    expect(row.roleAction).toEqual({ text: 'Make author', change: { role: 'author' }, toast: 'Nadia K. can now propose plugins' });
    expect(row.statusAction).toEqual({
      text: 'Restore', change: { status: 'active' }, toast: 'Nadia K. is restored. They get an email.', isDanger: false
    });
  });

  it('offers no action on the owner', () => {
    expect(toMemberRow({ ...LEA, role: 'owner' })).toMatchObject({
      roleText: 'Owner', isOwner: true, roleAction: null, statusAction: null
    });
  });

  it('names a member without a name by their email', () => {
    expect(toMemberRow({ ...LEA, name: '  ' })).toMatchObject({
      name: 'lea.martin@example.com', initials: 'LM', detail: 'lea.martin@example.com, joined Nov 2026'
    });
  });

  it('reads the missing values safely', () => {
    expect(toMemberRow({
      id: 'x', role: 'admin', status: 'lost', boardCount: -1, pluginCount: '2'
    })).toMatchObject({
      name: '',
      initials: '',
      detail: '',
      roleText: '',
      boardCount: 0,
      pluginCount: 0,
      statusPill: { label: 'Active', tone: 'ok' },
      roleAction: null
    });
  });
});

describe('toMemberRows', () => {
  it('keeps the members with an id, in the order of the API', () => {
    expect(toMemberRows([null, { id: '' }, 3, LEA, { ...LEA, id: 'member-tom' }]).map(({ id }) => id))
      .toEqual(['member-lea', 'member-tom']);
  });

  it.each([undefined, null, 'members', {}])('gives no row for %j', (members) => {
    expect(toMemberRows(members)).toEqual([]);
  });
});

describe('toCountText', () => {
  it.each([
    [{ shown: 5, total: 5 }, '5 members'],
    [{ shown: 1, total: 1 }, '1 member'],
    [{ shown: 0, total: 0 }, '0 members'],
    [{ shown: 200, total: 340 }, '200 of 340 members'],
    [{ shown: 3, total: null }, '3 members'],
    [{ shown: 3, total: 1 }, '3 members']
  ])('writes %j as %s', (params, text) => {
    expect(toCountText(params)).toBe(text);
  });
});
