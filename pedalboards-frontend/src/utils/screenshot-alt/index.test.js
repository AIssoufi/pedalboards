import { toScreenshotAlt } from './index';

describe('toScreenshotAlt', () => {
  it('names the plugin by its title', () => {
    expect(toScreenshotAlt('Spice')).toBe('Screenshot of Spice');
  });

  it('drops the spaces around the title', () => {
    expect(toScreenshotAlt('  CS Chorus 1 ')).toBe('Screenshot of CS Chorus 1');
  });

  it.each([undefined, null, '', '   ', 42, {}, ['Spice']])(
    'falls back to a generic text for %p',
    (title) => {
      expect(toScreenshotAlt(title)).toBe('Plugin screenshot');
    }
  );
});
