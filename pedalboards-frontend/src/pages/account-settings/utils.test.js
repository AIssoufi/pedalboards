import { pickActiveSectionId } from './utils';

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
