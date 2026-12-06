import { isProviderUrl } from '.';

describe('isProviderUrl', () => {
  it.each([
    'https://github.com/login/oauth/authorize?client_id=x',
    'https://accounts.google.com/o/oauth2/v2/auth?prompt=select_account'
  ])('accepts %j', (value) => {
    expect(isProviderUrl(value)).toBe(true);
  });

  it.each([
    'http://github.com/login', 'javascript:alert(1)', '/board', 'github.com', '', undefined, null, 42
  ])('refuses %j', (value) => {
    expect(isProviderUrl(value)).toBe(false);
  });
});
