// Utils
import {
  isOwner, toHomePath, toRoleText, usesAuthorSpace
} from '.';

const OWNER = { id: 'member-1', role: 'owner' };
const AUTHOR = { id: 'member-2', role: 'author' };
const MEMBER = { id: 'member-3', role: 'member' };

describe('isOwner', () => {
  it('tells the owner apart', () => {
    expect(isOwner(OWNER)).toBe(true);
  });

  it.each([AUTHOR, MEMBER, { role: 'Owner' }, {}, null, undefined])('is false for %j', member => {
    expect(isOwner(member)).toBe(false);
  });
});

describe('usesAuthorSpace', () => {
  it.each([AUTHOR, MEMBER])('opens the author space to %j', member => {
    expect(usesAuthorSpace(member)).toBe(true);
  });

  it.each([OWNER, { role: 'admin' }, { role: '' }, {}, null, undefined])('keeps %j out of it', member => {
    expect(usesAuthorSpace(member)).toBe(false);
  });
});

describe('toHomePath', () => {
  it('sends the owner to the list of the plugins', () => {
    expect(toHomePath(OWNER)).toBe('/plugins');
  });

  it.each([AUTHOR, MEMBER, null])('sends %j to their own plugins', member => {
    expect(toHomePath(member)).toBe('/my-plugins');
  });
});

describe('toRoleText', () => {
  it.each([['owner', 'Owner'], ['author', 'Plugin author'], ['member', 'Member']])('names the role %s', (role, text) => {
    expect(toRoleText(role)).toBe(text);
  });

  it.each([['an unknown role', 'admin'], ['no role', undefined], ['a property of objects', 'toString'], ['a number', 1]])(
    'gives an empty text for %s',
    (title, role) => {
      expect(toRoleText(role)).toBe('');
    }
  );
});
