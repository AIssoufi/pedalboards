// Utils
import { buildSiteSignInAddress } from '.';

describe('buildSiteSignInAddress', () => {
  it('names the page of the admin to go back to', () => {
    expect(buildSiteSignInAddress({
      siteUrl: 'http://localhost:3001', next: 'http://localhost:3002/plugins/gate/edit?tab=1'
    })).toBe('http://localhost:3001/signin?next=http%3A%2F%2Flocalhost%3A3002%2Fplugins%2Fgate%2Fedit%3Ftab%3D1');
  });

  it('keeps the sign-in page at the root of the site, whatever the path of its address', () => {
    expect(buildSiteSignInAddress({ siteUrl: 'https://pedalboards.issoufi.fr/plugins' }))
      .toBe('https://pedalboards.issoufi.fr/signin');
  });

  it.each([
    ['no page to go back to', undefined],
    ['an empty page', ''],
    ['a blank page', '   ']
  ])('builds the plain sign-in page with %s', (title, next) => {
    expect(buildSiteSignInAddress({ siteUrl: 'http://localhost:3001', next })).toBe('http://localhost:3001/signin');
  });

  it.each([
    ['no parameters', undefined],
    ['no site', { next: 'http://localhost:3002/plugins' }],
    ['an empty site', { siteUrl: '' }],
    ['a site that is not an address', { siteUrl: 'localhost:3001' }],
    ['a site that is not a text', { siteUrl: 42 }]
  ])('gives an empty text with %s', (title, params) => {
    expect(buildSiteSignInAddress(params)).toBe('');
  });
});
