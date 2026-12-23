// Utils
import { buildOfficialPageSentence, parseOfficialUrl } from './utils';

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

describe('buildOfficialPageSentence', () => {
  it.each([
    ['http://quitte.de/dsp/caps.html#AutoFilter', 'Opens quitte.de in a new tab.'],
    ['https://www.example.com/doc', 'Opens example.com in a new tab.'],
    ['https://wwwhat.example.com', 'Opens wwwhat.example.com in a new tab.'],
    ['http://example.com:8080/', 'Opens example.com:8080 in a new tab.'],
    ['https://quitte.de@example.com/', 'Opens example.com in a new tab.']
  ])('names the site of %j', (officialUrl, sentence) => {
    expect(buildOfficialPageSentence(new URL(officialUrl))).toBe(sentence);
  });

  it('says that no official page is known', () => {
    expect(buildOfficialPageSentence(null)).toBe('No official page is known for this plugin.');
  });
});
