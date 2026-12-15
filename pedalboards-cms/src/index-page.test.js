// Dependencies
import { readFileSync } from 'node:fs';

// Constants
// The path is passed as a variable: Vite would rewrite `new URL()` of a literal path into the address
// that serves the file
const readProjectFile = relativePath => (
  readFileSync(new URL(relativePath, import.meta.url), 'utf8')
);

const PAGE_TEMPLATE = readProjectFile('../index.html');

describe('the page of the admin', () => {
  it('declares English, the language of its text, and no other language', () => {
    expect(PAGE_TEMPLATE).toContain('<html lang="en">');
    expect(PAGE_TEMPLATE.match(/\slang=/g)).toHaveLength(1);
  });

  it('titles the page Pedalboards admin', () => {
    expect(PAGE_TEMPLATE).toContain('<title>Pedalboards admin</title>');
  });

  it('keeps the admin out of search engines', () => {
    expect(PAGE_TEMPLATE).toContain('<meta name="robots" content="noindex, nofollow">');
  });

  it('shows the icon of the site in the tab, as a vector first, then at 16, 32 and 48 px', () => {
    const svgIcon = '<link rel="icon" href="/favicon.svg" type="image/svg+xml">';
    const icoIcon = '<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">';

    expect(PAGE_TEMPLATE).toContain(svgIcon);
    expect(PAGE_TEMPLATE).toContain(icoIcon);
    // In the order of the site: the vector first, the .ico for the browsers that read no SVG
    expect(PAGE_TEMPLATE.indexOf(svgIcon)).toBeLessThan(PAGE_TEMPLATE.indexOf(icoIcon));
  });

  it('gives the home screen of iOS the 180 px icon of the site', () => {
    expect(PAGE_TEMPLATE)
      .toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">');
  });
});
