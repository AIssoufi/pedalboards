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
  it('tells an author that their changes go through a review', () => {
    expect(toPluginsText('author')).toBe('You are the author of plugins in the library. Changes you propose go through a review before they go live.');
  });

  it('invites a member to propose a plugin', () => {
    expect(toPluginsText('member')).toBe('Missing a plugin? Propose it: the owner of the site reviews it before it appears in the library.');
  });

  it.each(['owner', 'toString', undefined])('gives no sentence for %j', (role) => {
    expect(toPluginsText(role)).toBe('');
  });
});
