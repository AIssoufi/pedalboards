// Utils
import { buildDownloadText } from '.';

describe('buildDownloadText', () => {
  it.each([
    ['Fomp', 'In the Fomp download'],
    ['mda VST plug-ins', 'In the mda VST plug-ins download'],
    ['  Guitarix\n', 'In the Guitarix download'],
    ['<b>CAPS</b>', 'In the <b>CAPS</b> download']
  ])('names the download %j', (packageName, text) => {
    expect(buildDownloadText(packageName)).toBe(text);
  });

  it.each([undefined, null, '', '   ', '\t\n', 0, 42, true, ['Fomp'], {}])('gives an empty text for %j', (packageName) => {
    expect(buildDownloadText(packageName)).toBe('');
  });
});
