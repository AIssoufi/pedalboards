import { ADMIN_PANEL_PATH } from './constants';
import { getAdminPanelUrl, isInsideLink } from './utils';

describe('getAdminPanelUrl', () => {
  it('links to the login page of the CMS', () => {
    expect(getAdminPanelUrl('http://localhost:3002')).toBe(`http://localhost:3002${ADMIN_PANEL_PATH}`);
  });

  it.each([['an empty', ''], ['a missing', undefined], ['a null', null]])('gives no link for %s address', (label, cmsUrl) => {
    expect(getAdminPanelUrl(cmsUrl)).toBeNull();
  });
});

describe('isInsideLink', () => {
  /**
   * Builds a link holding a badge, inside a navigation.
   *
   * @returns {{ nav: HTMLElement, link: HTMLAnchorElement, badge: HTMLSpanElement }} The elements.
   */
  const buildLink = () => {
    const nav = document.createElement('nav');
    const link = document.createElement('a');
    const badge = document.createElement('span');
    link.href = '/plugins';
    link.append(badge);
    nav.append(link);
    return { nav, link, badge };
  };

  it('finds a click on a link or inside it', () => {
    const { link, badge } = buildLink();

    expect(isInsideLink(link)).toBe(true);
    expect(isInsideLink(badge)).toBe(true);
  });

  it('ignores a click beside the links', () => {
    expect(isInsideLink(buildLink().nav)).toBe(false);
  });

  it('ignores an anchor without an address, which leads nowhere', () => {
    expect(isInsideLink(document.createElement('a'))).toBe(false);
  });

  it.each([['null', null], ['undefined', undefined], ['the document', document], ['a text', 'a']])(
    'ignores %s',
    (label, target) => {
      expect(isInsideLink(target)).toBe(false);
    }
  );
});
