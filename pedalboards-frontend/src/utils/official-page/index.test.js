// Utils
import { getOfficialSite, parseOfficialUrl } from '.';

describe('parseOfficialUrl', () => {
  it.each([
    'http://quitte.de/dsp/caps.html#AutoFilter',
    'https://k-devices.com/products/wov/',
    'HTTPS://example.com/',
    'https://example.com/a%20page?q=100%25#a%20part'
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
    'https://my site.org/page',
    'https://my%20site.org/',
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

  describe('in Chromium, which escapes a broken host', () => {
    const NativeURL = URL;

    beforeEach(() => {
      vi.stubGlobal('URL', class {
        constructor(address) {
          const [, host] = address.split('//');
          const [name] = host.split('/');
          const escapedName = name.replaceAll(' ', '%20');
          if (escapedName === name && !name.includes('%')) return new NativeURL(address);

          return { hostname: escapedName, href: address.replace(name, escapedName) };
        }
      });
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it.each(['https://my site.org/page', 'https://my%20site.org/'])('takes %j as missing', (officialUrl) => {
      expect(new URL(officialUrl).hostname).toBe('my%20site.org');
      expect(parseOfficialUrl(officialUrl)).toBeNull();
    });

    it('still reads an address whose path is escaped', () => {
      expect(parseOfficialUrl('https://example.com/a%20page').href).toBe('https://example.com/a%20page');
    });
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
