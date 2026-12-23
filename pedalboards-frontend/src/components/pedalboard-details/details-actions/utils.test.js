// Utils
import { buildOfficialPageText } from './utils';

describe('buildOfficialPageText', () => {
  it.each([
    ['http://quitte.de/dsp/caps.html#AutoFilter', 'Opens quitte.de in a new tab.'],
    ['https://www.example.com/doc', 'Opens example.com in a new tab.']
  ])('names the site of %j', (officialUrl, text) => {
    expect(buildOfficialPageText({ officialPage: new URL(officialUrl) })).toBe(text);
  });

  it('says that no official page is known', () => {
    expect(buildOfficialPageText({ officialPage: null })).toBe('No official page is known for this plugin.');
  });

  it.each([
    ['Fomp', 'Opens gitlab.com in a new tab. In the Fomp download.'],
    ['  Fomp ', 'Opens gitlab.com in a new tab. In the Fomp download.']
  ])('names the site, then the download %j', (packageName, text) => {
    expect(buildOfficialPageText({ officialPage: new URL('https://gitlab.com/drobilla/fomp'), packageName })).toBe(text);
  });

  it('names the download of a plugin without an official page', () => {
    expect(buildOfficialPageText({ officialPage: null, packageName: 'CAPS' }))
      .toBe('No official page is known for this plugin. In the CAPS download.');
  });

  it.each([undefined, null, '', '   ', 42, {}])('names the site alone for a download of %j', (packageName) => {
    expect(buildOfficialPageText({ officialPage: new URL('https://abgate.sourceforge.io/'), packageName }))
      .toBe('Opens abgate.sourceforge.io in a new tab.');
  });
});
