// Utils
import {
  isPending, toEyebrow, toLede, toProposalPictureUrl
} from './utils';

// Saturday 6 December 2026, mid-morning in the time zone of the tests
const NOW = new Date(2026, 11, 6, 10, 0);

describe('toEyebrow', () => {
  it('tells the kind, the author and the day of a proposal', () => {
    expect(toEyebrow({
      submission: { kind: 'update', updatedAt: new Date(2026, 11, 6, 8).toISOString(), author: { name: 'Léa Martin' } },
      now: NOW
    })).toBe('Update proposed by Léa Martin, today');
    expect(toEyebrow({
      submission: { kind: 'new', updatedAt: new Date(2026, 11, 3, 12).toISOString(), author: { name: 'Tom Becker' } },
      now: NOW
    })).toBe('New plugin proposed by Tom Becker, 3 days ago');
  });

  it.each([
    [{ kind: 'update', updatedAt: 'soon', author: null }, 'Update proposed by A member'],
    [null, 'New plugin proposed by A member']
  ])('reads %j safely', (submission, text) => {
    expect(toEyebrow({ submission, now: NOW })).toBe(text);
  });
});

describe('toLede', () => {
  it.each([
    ['pending', 'Nothing changes on the site until you approve.'],
    ['changes_requested', 'You asked for changes. The author sees your note on their proposal.'],
    ['approved', 'Approved: it is live on the site.'],
    ['rejected', 'Rejected: the site did not change.'],
    ['toString', 'Nothing changes on the site until you approve.'],
    [undefined, 'Nothing changes on the site until you approve.']
  ])('writes the line of %s', (status, lede) => {
    expect(toLede(status)).toBe(lede);
  });
});

describe('toProposalPictureUrl', () => {
  it('shows the proposed picture while the proposal holds one', () => {
    expect(toProposalPictureUrl({ submission: { id: 'proposal-1', hasImage: true }, plugin: { thumbnailUrl: 'https://cdn/a.png' } }))
      .toBe('http://localhost:8080/api/admin/submissions/proposal-1/image');
  });

  it('shows the picture on the site otherwise', () => {
    expect(toProposalPictureUrl({ submission: { id: 'proposal-1', hasImage: false }, plugin: { screenshotUrl: 'https://cdn/a.png' } }))
      .toBe('https://cdn/a.png');
  });

  it.each([{}, { submission: null, plugin: null }])('gives an empty text for %j', (params) => {
    expect(toProposalPictureUrl(params)).toBe('');
  });
});

describe('isPending', () => {
  it.each([
    [{ status: 'pending' }, true],
    [{ status: 'approved' }, false],
    [null, false]
  ])('tells whether %j is pending', (submission, pending) => {
    expect(isPending(submission)).toBe(pending);
  });
});
