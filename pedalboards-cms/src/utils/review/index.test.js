// Utils
import {
  countFailedChecks, readReviewStatus, toAuthorFirstName, toAuthorName, toProposalTitle
} from '.';

describe('readReviewStatus', () => {
  it.each(['pending', 'changes_requested', 'approved', 'rejected'])('keeps the status %s', (status) => {
    expect(readReviewStatus(status)).toBe(status);
  });

  it.each([null, undefined, '', 'Pending', 'lost', 3, ['approved']])('falls back to pending for %j', (value) => {
    expect(readReviewStatus(value)).toBe('pending');
  });
});

describe('toProposalTitle', () => {
  it('names a new plugin by its proposed label, else its name', () => {
    expect(toProposalTitle({ submission: { kind: 'new', pluginId: 'tb-fuzz', fields: { name: 'TB Fuzz' } } })).toBe('TB Fuzz');
    expect(toProposalTitle({
      submission: { kind: 'new', pluginId: 'tb-fuzz', fields: { name: 'TB Fuzz', label: ' Fuzz Box ' } }
    })).toBe('Fuzz Box');
  });

  it('names an update after its plugin on the site', () => {
    const submission = { kind: 'update', pluginId: 'lm-bitcrusher', fields: { name: 'LM Crusher' } };

    expect(toProposalTitle({ submission, plugin: { name: 'LM Bitcrusher' } })).toBe('Changes to LM Bitcrusher');
  });

  it('names an update after its proposed name when the plugin is gone', () => {
    const submission = { kind: 'update', pluginId: 'lm-bitcrusher', fields: { name: 'LM Crusher' } };

    expect(toProposalTitle({ submission, plugin: null })).toBe('Changes to LM Crusher');
  });

  it('falls back to the id of the plugin', () => {
    expect(toProposalTitle({ submission: { kind: 'update', pluginId: 'gate', fields: {} } })).toBe('Changes to gate');
    expect(toProposalTitle({ submission: { kind: 'new', pluginId: 'gate', fields: null } })).toBe('gate');
  });

  it.each([undefined, {}, { submission: null }, { submission: { pluginId: 7 } }])('gives an empty text for %j', (params) => {
    expect(toProposalTitle(params)).toBe('');
  });
});

describe('toAuthorName', () => {
  it('gives the name, trimmed', () => {
    expect(toAuthorName({ name: ' Léa Martin ' })).toBe('Léa Martin');
  });

  it.each([null, undefined, {}, { name: '  ' }, { name: 4 }])('calls %j a member', (author) => {
    expect(toAuthorName(author)).toBe('A member');
  });
});

describe('toAuthorFirstName', () => {
  it.each([
    [{ name: 'Léa Martin' }, 'Léa'],
    [{ name: '  Tom  ' }, 'Tom'],
    [{ name: '' }, 'the author'],
    [null, 'the author']
  ])('gives the first name of %j', (author, name) => {
    expect(toAuthorFirstName(author)).toBe(name);
  });
});

describe('countFailedChecks', () => {
  it('counts the failed checks', () => {
    expect(countFailedChecks([
      { id: 'controls', status: 'pass' },
      { id: 'id', status: 'fail' },
      { id: 'author', status: 'fail' },
      { id: 'picture', status: 'none' }
    ])).toBe(2);
  });

  it.each([null, undefined, 'fail', {}, [null, 3]])('gives 0 for %j', (checks) => {
    expect(countFailedChecks(checks)).toBe(0);
  });
});
