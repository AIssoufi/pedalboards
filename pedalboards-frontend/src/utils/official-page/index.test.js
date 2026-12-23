// Utils
import { getOfficialSite, parseOfficialUrl } from '.';

describe('parseOfficialUrl', () => {
  it.each([
    'http://quitte.de/dsp/caps.html#AutoFilter',
    'https://k-devices.com/products/wov/',
    'HTTPS://example.com/'
  ])('reads the web address %j', (officialUrl) => {
    expect(parseOfficialUrl(officialUrl).href).toBe(officialUrl.replace('HTTPS', 'https'));
  });

  it.each([
    'javascript:alert(1)',
    'javascript://example.com/%0Aalert(1)',
    ' https://example.com',
    'data:text/html,https://example.com',
    'ftp://example.com/file',
    '//example.com',
    'http:example.com',
    'https://',
    'http://[bad',
    'example.com',
    '',
    '   ',
    undefined,
    null,
    3,
    ['https://example.com'],
    {}
  ])('takes %j as missing', (officialUrl) => {
    expect(parseOfficialUrl(officialUrl)).toBeNull();
  });
});

describe('getOfficialSite', () => {
  it.each([
    ['http://quitte.de/dsp/caps.html#AutoFilter', 'quitte.de'],
    ['https://www.example.com/doc', 'example.com'],
    ['https://WWW.Example.com/', 'example.com'],
    ['https://wwwhat.example.com', 'wwwhat.example.com'],
    ['http://example.com:8080/', 'example.com:8080'],
    ['https://quitte.de@example.com/', 'example.com']
  ])('names the site of %j', (officialUrl, site) => {
    expect(getOfficialSite(new URL(officialUrl))).toBe(site);
  });
});
