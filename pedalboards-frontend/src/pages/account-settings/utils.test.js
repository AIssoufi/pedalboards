import { pickActiveSectionId, toPluginsText, toSectionList } from './utils';

const SECTIONS = [{ id: 'profile' }, { id: 'sign-in-methods' }, { id: 'your-data' }];

describe('pickActiveSectionId', () => {
  it('picks the section that the hash names', () => {
    expect(pickActiveSectionId({ hash: '#your-data', sections: SECTIONS })).toBe('your-data');
  });

  it.each(['', '#', '#unknown', 'your', undefined, null])('picks the first section for the hash %j', (hash) => {
    expect(pickActiveSectionId({ hash, sections: SECTIONS })).toBe('profile');
  });

  it.each([[[]], [undefined], [null]])('picks none without sections (%j)', (sections) => {
    expect(pickActiveSectionId({ hash: '#profile', sections })).toBeUndefined();
  });
});

describe('toSectionList', () => {
  const idsOf = sections => sections.map(({ id }) => id);

  it.each(['member', 'author'])('gives a %s the Plugins section, after the sign-in methods', (role) => {
    expect(idsOf(toSectionList(role))).toEqual(['profile', 'sign-in-methods', 'plugins', 'your-data', 'delete-account']);
  });

  it.each(['owner', undefined, 'admin', null])('leaves the Plugins section out for %j', (role) => {
    expect(idsOf(toSectionList(role))).toEqual(['profile', 'sign-in-methods', 'your-data', 'delete-account']);
  });
});

describe('toPluginsText', () => {
  const AUTHOR_WITHOUT_COUNT = 'You are the author of plugins in the library. Changes you propose go through a review before they go live.';

  it.each([
    [1, 'You are the author of 1 plugin. Changes you propose go through a quick review before they go live.'],
    [2, 'You are the author of 2 plugins. Changes you propose go through a quick review before they go live.'],
    [12, 'You are the author of 12 plugins. Changes you propose go through a quick review before they go live.']
  ])('tells an author of %i how many plugins they have', (pluginCount, text) => {
    expect(toPluginsText({ role: 'author', pluginCount })).toBe(text);
  });

  it.each([
    ['an older API without the count', undefined],
    ['no plugin left', 0],
    ['a count below zero', -1],
    ['a count that is not whole', 1.5],
    ['a count that is not a number', '2']
  ])('keeps the sentence without a count for %s', (description, pluginCount) => {
    expect(toPluginsText({ role: 'author', pluginCount })).toBe(AUTHOR_WITHOUT_COUNT);
  });

  it('invites a member to propose a plugin, whatever the count', () => {
    expect(toPluginsText({ role: 'member', pluginCount: 3 }))
      .toBe('Missing a plugin? Propose it: the owner of the site reviews it before it appears in the library.');
  });

  it.each(['owner', 'toString', undefined])('gives no sentence for %j', (role) => {
    expect(toPluginsText({ role, pluginCount: 2 })).toBe('');
  });

  it('gives no sentence without params', () => {
    expect(toPluginsText()).toBe('');
  });
});
