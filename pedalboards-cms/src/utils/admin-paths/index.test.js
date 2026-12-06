// Utils
import {
  toEditPluginPath, toEditProposalPath, toProposeChangesPath, toReviewProposalPath
} from '.';

describe('toEditPluginPath', () => {
  it('gives the edit address of a plugin', () => {
    expect(toEditPluginPath('mda-overdrive')).toBe('/plugins/mda-overdrive/edit');
  });

  it('encodes the id as one path step', () => {
    expect(toEditPluginPath('a/b c')).toBe('/plugins/a%2Fb%20c/edit');
  });

  it.each([
    ['an empty id', ''],
    ['a blank id', '   '],
    ['no id', undefined],
    ['null', null],
    ['a number', 42],
    ['an object', {}]
  ])('falls back to the list for %s', (_case, id) => {
    expect(toEditPluginPath(id)).toBe('/plugins');
  });
});

describe('toProposeChangesPath', () => {
  it('gives the form that proposes changes to a plugin, its id encoded', () => {
    expect(toProposeChangesPath('lm-bitcrusher')).toBe('/my-plugins/lm-bitcrusher/changes');
    expect(toProposeChangesPath('a/b')).toBe('/my-plugins/a%2Fb/changes');
  });

  it.each(['', ' ', undefined, null, 7])('falls back to the author space for %j', id => {
    expect(toProposeChangesPath(id)).toBe('/my-plugins');
  });
});

describe('toEditProposalPath', () => {
  it('gives the form of a proposal, its id encoded', () => {
    expect(toEditProposalPath('4b0c')).toBe('/my-plugins/proposals/4b0c');
    expect(toEditProposalPath('a?b')).toBe('/my-plugins/proposals/a%3Fb');
  });

  it.each(['', undefined, {}])('falls back to the author space for %j', id => {
    expect(toEditProposalPath(id)).toBe('/my-plugins');
  });
});

describe('toReviewProposalPath', () => {
  it('gives the review of a proposal, its id encoded', () => {
    expect(toReviewProposalPath('4b0c')).toBe('/review/4b0c');
    expect(toReviewProposalPath('a/b')).toBe('/review/a%2Fb');
  });

  it.each(['', '  ', undefined, null, 42])('falls back to the review queue for %j', id => {
    expect(toReviewProposalPath(id)).toBe('/review');
  });
});
