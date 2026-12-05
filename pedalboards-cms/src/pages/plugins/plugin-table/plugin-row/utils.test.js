// Utils
import { buildSitePluginUrl, pickPictureUrl, toPluginActionLabel } from './utils';

const THUMBNAIL_URL = 'https://cdn/thumb.png';
const SCREENSHOT_URL = 'https://cdn/shot.png';

describe('toPluginActionLabel', () => {
  it('names the plugin that the action acts on', () => {
    expect(toPluginActionLabel({ action: 'Edit', pluginName: 'Gate' })).toBe('Edit Gate');
  });

  it('trims the spaces around the name of the plugin', () => {
    expect(toPluginActionLabel({ action: 'Delete', pluginName: ' Gate  ' }))
      .toBe('Delete Gate');
  });

  it.each([
    ['an empty name', ''],
    ['a name of spaces', '   '],
    ['a missing name', undefined],
    ['null', null],
    ['a number', 42]
  ])('keeps the action alone for %s', (label, pluginName) => {
    expect(toPluginActionLabel({ action: 'Edit', pluginName })).toBe('Edit');
  });

  it('says that the action opens a new tab', () => {
    expect(toPluginActionLabel({ action: 'View', pluginName: 'Gate', opensInNewTab: true }))
      .toBe('View Gate (new tab)');
  });

  it('says where the action leads, before the new tab note', () => {
    expect(toPluginActionLabel({
      action: 'View', pluginName: 'Gate', destination: 'on the site', opensInNewTab: true
    })).toBe('View Gate on the site (new tab)');
  });

  it.each([undefined, '', null, 42])('leaves out a destination that is %p', destination => {
    expect(toPluginActionLabel({ action: 'View', pluginName: 'Gate', destination }))
      .toBe('View Gate');
  });

  it('says that the action opens a new tab for a plugin without a name', () => {
    expect(toPluginActionLabel({ action: 'View', opensInNewTab: true }))
      .toBe('View (new tab)');
  });

  it.each([
    ['the name alone without an action', { pluginName: 'Gate' }, 'Gate'],
    ['the name alone for an empty action', { action: '', pluginName: 'Gate' }, 'Gate'],
    ['the name alone for a null action', { action: null, pluginName: 'Gate' }, 'Gate'],
    ['the new tab note alone without an action or a name', { opensInNewTab: true },
      '(new tab)'],
    ['the name and the new tab note without an action',
      { pluginName: 'Gate', opensInNewTab: true }, 'Gate (new tab)']
  ])('gives %s, without spaces around', (label, params, expected) => {
    expect(toPluginActionLabel(params)).toBe(expected);
  });

  it('gives an empty label without parameters', () => {
    expect(toPluginActionLabel()).toBe('');
  });
});

describe('pickPictureUrl', () => {
  it('picks the thumbnail of the plugin', () => {
    expect(pickPictureUrl({ thumbnailUrl: THUMBNAIL_URL, screenshotUrl: SCREENSHOT_URL }))
      .toBe(THUMBNAIL_URL);
  });

  it.each([
    ['a missing thumbnail', undefined],
    ['an empty thumbnail', ''],
    ['a thumbnail of spaces', '   '],
    ['a thumbnail that is not a text', 42]
  ])('falls back on the screenshot for %s', (label, thumbnailUrl) => {
    expect(pickPictureUrl({ thumbnailUrl, screenshotUrl: SCREENSHOT_URL })).toBe(SCREENSHOT_URL);
  });

  it.each([
    ['a plugin without pictures', {}],
    ['a plugin with blank pictures', { thumbnailUrl: ' ', screenshotUrl: '' }],
    ['no plugin', undefined],
    ['null', null]
  ])('gives an empty text for %s', (label, plugin) => {
    expect(pickPictureUrl(plugin)).toBe('');
  });
});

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
