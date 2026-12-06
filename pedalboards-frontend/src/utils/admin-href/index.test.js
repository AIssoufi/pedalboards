// Utils
import { buildAdminHref } from '.';

describe('buildAdminHref', () => {
  it('links to the list of the plugins by default', () => {
    expect(buildAdminHref({ adminOrigin: 'http://localhost:3002' })).toBe('http://localhost:3002/plugins');
  });

  it('links to a page of the author space', () => {
    expect(buildAdminHref({ adminOrigin: 'https://admin.pedalboards.issoufi.fr', path: '/my-plugins/new' }))
      .toBe('https://admin.pedalboards.issoufi.fr/my-plugins/new');
  });

  it('drops the slashes and the spaces at the end of the address', () => {
    expect(buildAdminHref({ adminOrigin: ' https://admin.example// ', path: '/my-plugins' })).toBe('https://admin.example/my-plugins');
  });

  it.each(['', '  ', null, undefined, 42])('gives null without an address of the CMS (%j)', (adminOrigin) => {
    expect(buildAdminHref({ adminOrigin })).toBeNull();
  });

  it('gives null without parameters', () => {
    expect(buildAdminHref()).toBeNull();
  });
});
