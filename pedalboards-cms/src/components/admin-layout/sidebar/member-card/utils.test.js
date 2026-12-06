// Utils
import { buildSettingsAddress, readCardName, toSettingsLabel } from './utils';

describe('buildSettingsAddress', () => {
  it.each([
    ['the deployed site', 'https://pedalboards.issoufi.fr', 'https://pedalboards.issoufi.fr/me/settings'],
    ['the local site', 'http://localhost:3001', 'http://localhost:3001/me/settings'],
    ['a site with a trailing slash', 'http://localhost:3001/', 'http://localhost:3001/me/settings'],
    ['a site given with a path', 'https://pedalboards.issoufi.fr/plugins', 'https://pedalboards.issoufi.fr/me/settings']
  ])('opens the settings of %s', (description, siteUrl, expected) => {
    expect(buildSettingsAddress(siteUrl)).toBe(expected);
  });

  it.each([
    ['no address', undefined],
    ['an empty address', ''],
    ['a blank address', '  '],
    ['a relative address', 'pedalboards.issoufi.fr'],
    ['a value that is not a text', 42]
  ])('gives no address for %s', (description, siteUrl) => {
    expect(buildSettingsAddress(siteUrl)).toBe('');
  });
});

describe('toSettingsLabel', () => {
  it('names the person, their role and the destination', () => {
    expect(toSettingsLabel({ name: 'Issoufi ADAM', roleText: 'Owner' })).toBe('Issoufi ADAM, Owner: account settings');
  });

  it.each([['no role', undefined], ['an empty role', ''], ['a role that is not a text', 3]])('leaves out %s', (description, roleText) => {
    expect(toSettingsLabel({ name: 'Signed in', roleText })).toBe('Signed in: account settings');
  });
});

describe('readCardName', () => {
  it.each([
    ['the display name, trimmed', { name: ' Léa Martin ', email: 'lea@example.com' }, 'Léa Martin'],
    ['the email without a display name', { name: '', email: 'lea@example.com' }, 'lea@example.com'],
    ['the email with a blank display name', { name: '   ', email: ' lea@example.com ' }, 'lea@example.com'],
    ['nothing without either', { name: '', email: '' }, ''],
    ['nothing for values that are not texts', { name: 42, email: null }, ''],
    ['nothing without a member', undefined, ''],
    ['nothing for a null member', null, '']
  ])('gives %s', (title, member, name) => {
    expect(readCardName(member)).toBe(name);
  });
});
