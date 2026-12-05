// Utils
import { buildSitePluginUrl } from '.';

describe('buildSitePluginUrl', () => {
  it('builds the address of the page of the plugin on the site', () => {
    expect(buildSitePluginUrl({ siteUrl: 'https://pedalboards.issoufi.fr', id: 'gate' }))
      .toBe('https://pedalboards.issoufi.fr/plugin/gate');
  });

  it('encodes the characters of the id that would change the address', () => {
    expect(buildSitePluginUrl({ siteUrl: 'https://site', id: 'gate/v2?x#y' }))
      .toBe('https://site/plugin/gate%2Fv2%3Fx%23y');
  });

  it.each(['', '  ', undefined, null, 42])('leads to the list of the site for the id %p', id => {
    expect(buildSitePluginUrl({ siteUrl: 'https://site', id })).toBe('https://site/plugins');
  });

  it.each([undefined, null, 42])('gives the path alone for the site address %p', siteUrl => {
    expect(buildSitePluginUrl({ siteUrl, id: 'gate' })).toBe('/plugin/gate');
  });

  it('gives the path of the list without parameters', () => {
    expect(buildSitePluginUrl()).toBe('/plugins');
  });
});
