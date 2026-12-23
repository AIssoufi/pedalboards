// Utils
import { toSystemRows } from './utils';

describe('toSystemRows', () => {
  it('orders the systems and their formats as the page does, whatever the order of the API', () => {
    expect(toSystemRows({
      macos: ['standalone', 'au', 'vst3'],
      windows: ['vst3', 'vst2'],
      linux: ['ladspa', 'lv2']
    })).toEqual([
      { name: 'Linux', formats: 'LV2, LADSPA' },
      { name: 'Windows', formats: 'VST2, VST3' },
      { name: 'macOS', formats: 'VST3, AU, Standalone' }
    ]);
  });

  it('leaves out the systems and the formats that it does not know', () => {
    expect(toSystemRows({ beos: ['lv2'], linux: ['clap', 'lv2', null, 3] })).toEqual([{ name: 'Linux', formats: 'LV2' }]);
  });

  it.each([[[]], [null], ['lv2'], [['clap']], [{ lv2: true }]])('keeps a system without a known format, for %j', (formats) => {
    expect(toSystemRows({ linux: formats })).toEqual([{ name: 'Linux', formats: '' }]);
  });

  it('names a format once when the API repeats it', () => {
    expect(toSystemRows({ linux: ['lv2', 'lv2'] })).toEqual([{ name: 'Linux', formats: 'LV2' }]);
  });

  it.each([undefined, null, {}, [], ['linux'], 'linux', '', 3, true, { beos: ['lv2'] }])('gives no system for %j', (systems) => {
    expect(toSystemRows(systems)).toEqual([]);
  });
});
