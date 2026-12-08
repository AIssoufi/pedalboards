// Dependencies
import { readFileSync } from 'node:fs';

const readProjectFile = relativePath => (
  readFileSync(new URL(relativePath, import.meta.url), 'utf8')
);

describe('the color of the browser bar', () => {
  const manifest = JSON.parse(readProjectFile('../public/manifest.json'));
  const page = new DOMParser().parseFromString(readProjectFile('../index.html'), 'text/html');
  const themeColorTags = page.head.querySelectorAll('meta[name="theme-color"]');

  it('sets one color for every visitor, whatever the system prefers', () => {
    expect(themeColorTags).toHaveLength(1);
    // A tag for `(prefers-color-scheme: light)` would paint the bar light over the dark theme,
    // which a visitor who never picked a theme sees whatever the system prefers
    expect(themeColorTags[0].hasAttribute('media')).toBe(false);
  });

  it('gives the bar of a browser tab the color of the installed app', () => {
    expect(manifest.theme_color).toMatch(/^#[0-9A-F]{6}$/);
    expect(themeColorTags[0].getAttribute('content')).toBe(manifest.theme_color);
  });
});
