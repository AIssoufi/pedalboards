import { toMember } from './utils';

describe('toMember', () => {
  it('keeps the name, the address and the role of the user', () => {
    const user = {
      id: 'u1', name: ' Léa Martin ', email: 'lea@example.com', role: 'owner', image: 'https://x/y.png'
    };

    expect(toMember(user)).toEqual({
      name: 'Léa Martin', hasDisplayName: true, email: 'lea@example.com', role: 'owner'
    });
  });

  it.each([
    ['an empty name', ''],
    ['a name of spaces', '   '],
    ['no name', undefined],
    ['a name that is not a text', 42]
  ])('names the member after the start of the address for %s, and tells that the account has no name', (description, name) => {
    const member = toMember({ name, email: 'lea.martin@example.com', role: 'member' });

    expect(member.name).toBe('lea.martin');
    expect(member.hasDisplayName).toBe(false);
  });

  it.each(['admin', '', undefined, null, 3])('reads the unknown role %j as a plain member', (role) => {
    expect(toMember({ name: 'Léa', email: 'lea@example.com', role }).role).toBe('member');
  });

  it.each([
    ['no user', undefined],
    ['null', null],
    ['a text', 'lea@example.com'],
    ['a user without an address', { name: 'Léa', role: 'member' }],
    ['a user with an empty address', { name: 'Léa', email: ' ', role: 'member' }],
    ['a suspended user', { name: 'Léa', email: 'lea@example.com', status: 'suspended' }]
  ])('gives no member for %s', (description, user) => {
    expect(toMember(user)).toBeNull();
  });
});
