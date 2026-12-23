// Constants
import { OFFICIAL_URL_ERROR, PRICES, SYSTEM_FORMATS } from './constants';

// Utils
import {
  isPrice, toFactFields, toFactValues, toggleFormat, toggleSystem, toOfficialUrlError, toSystemChoices
} from '.';

const NO_SYSTEMS = {
  linux: { isChecked: false, formats: [] },
  windows: { isChecked: false, formats: [] },
  macos: { isChecked: false, formats: [] }
};

const EPIANO = {
  officialUrl: 'https://mda.example/epiano',
  systems: { linux: ['lv2'], windows: ['vst2', 'vst3'], macos: [] },
  price: 'free',
  licence: 'GPL-3.0-or-later',
  package: 'MDA'
};

describe('SYSTEM_FORMATS', () => {
  it('gives AU to macOS only, and the other formats to every system', () => {
    expect(SYSTEM_FORMATS.get('linux')).not.toContain('au');
    expect(SYSTEM_FORMATS.get('windows')).not.toContain('au');
    expect(SYSTEM_FORMATS.get('macos')).toHaveLength(SYSTEM_FORMATS.get('linux').length + 1);
    expect(SYSTEM_FORMATS.get('macos')).toContain('au');
  });
});

describe('isPrice', () => {
  it.each(PRICES)('takes the price "%s"', price => {
    expect(isPrice(price)).toBe(true);
  });

  it.each(['Free', '12 €', 0, null, undefined])('refuses %p', price => {
    expect(isPrice(price)).toBe(false);
  });
});

describe('toSystemChoices', () => {
  it('checks the systems of the plugin, one without a format too', () => {
    expect(toSystemChoices(EPIANO.systems)).toEqual({
      linux: { isChecked: true, formats: ['lv2'] },
      windows: { isChecked: true, formats: ['vst2', 'vst3'] },
      macos: { isChecked: true, formats: [] }
    });
  });

  it('orders the formats as the site, and leaves out those that the system lacks', () => {
    expect(toSystemChoices({ linux: ['vst3', 'au', 'lv2', 'exe', 'lv2'], beos: ['lv2'] })).toEqual({
      ...NO_SYSTEMS, linux: { isChecked: true, formats: ['lv2', 'vst3'] }
    });
  });

  it.each([undefined, null, 'linux', 42, [], {}])('checks nothing for %p', systems => {
    expect(toSystemChoices(systems)).toEqual(NO_SYSTEMS);
  });

  it.each([null, 'lv2', 42])('reads the formats %p as none', formats => {
    expect(toSystemChoices({ linux: formats }).linux).toEqual({ isChecked: true, formats: [] });
  });
});

describe('toggleSystem', () => {
  it('unchecks a system and keeps its formats, which come back with it', () => {
    const choices = toSystemChoices(EPIANO.systems);
    const unchecked = toggleSystem({ choices, system: 'windows' });

    expect(unchecked.windows).toEqual({ isChecked: false, formats: ['vst2', 'vst3'] });
    expect(toggleSystem({ choices: unchecked, system: 'windows' })).toEqual(choices);
    expect(choices.windows.isChecked).toBe(true);
  });

  it.each(['beos', '', undefined, 'constructor'])('changes nothing for the system %p', system => {
    expect(toggleSystem({ choices: NO_SYSTEMS, system })).toBe(NO_SYSTEMS);
  });
});

describe('toggleFormat', () => {
  const choices = toSystemChoices({ macos: ['vst3'] });

  it('checks a format in the order of the site, then unchecks it', () => {
    const checked = toggleFormat({ choices, system: 'macos', format: 'lv2' });

    expect(checked.macos).toEqual({ isChecked: true, formats: ['lv2', 'vst3'] });
    expect(toggleFormat({ choices: checked, system: 'macos', format: 'lv2' })).toEqual(choices);
  });

  it.each([
    ['a format that the system lacks', { system: 'windows', format: 'au' }],
    ['an unknown format', { system: 'macos', format: 'exe' }],
    ['an unknown system', { system: 'beos', format: 'lv2' }],
    ['a system that is not checked', { system: 'linux', format: 'lv2' }],
    ['nothing', {}]
  ])('changes nothing for %s', (label, change) => {
    expect(toggleFormat({ choices, ...change })).toBe(choices);
  });
});

describe('toOfficialUrlError', () => {
  it.each([
    '', '   ', 'https://mda.example', ' http://mda.example/epiano?lang=en ', 'HTTPS://MDA.EXAMPLE'
  ])('accepts %p', officialUrl => {
    expect(toOfficialUrlError(officialUrl)).toBe('');
  });

  it.each([
    'mda.example', 'www.mda.example', 'ftp://mda.example', 'javascript:alert(1)', '//mda.example',
    'https://', 'https:mda.example', 'https://mda example',
    'https://mda%20epiano.example/'
  ])('refuses %p', officialUrl => {
    expect(toOfficialUrlError(officialUrl)).toBe(OFFICIAL_URL_ERROR);
  });

  it.each([undefined, null, 42])('reads %p as an empty address', officialUrl => {
    expect(toOfficialUrlError(officialUrl)).toBe('');
  });
});

describe('toFactValues', () => {
  it('gives the facts of the plugin', () => {
    expect(toFactValues(EPIANO)).toEqual({ ...EPIANO, systems: toSystemChoices(EPIANO.systems) });
  });

  it.each([
    undefined, null, {},
    {
      officialUrl: null, systems: null, price: null, licence: null, package: null
    },
    {
      officialUrl: 42, systems: 'linux', price: '12 €', licence: [], package: {}
    }
  ])('gives empty facts for %p', plugin => {
    expect(toFactValues(plugin)).toEqual({
      officialUrl: '', systems: NO_SYSTEMS, price: '', licence: '', package: ''
    });
  });
});

describe('toFactFields', () => {
  it('gives back the facts of a plugin that nobody changed', () => {
    const { systems, ...facts } = EPIANO;
    const fields = toFactFields(toFactValues(EPIANO));

    expect(fields).toEqual({ ...facts, systems: expect.any(String) });
    expect(JSON.parse(fields.systems)).toEqual(systems);
  });

  it('leaves out the formats of a system that is not checked', () => {
    const values = toFactValues(EPIANO);
    const systems = toggleSystem({ choices: values.systems, system: 'windows' });

    expect(JSON.parse(toFactFields({ ...values, systems }).systems))
      .toEqual({ linux: ['lv2'], macos: [] });
  });

  it('trims the texts', () => {
    expect(toFactFields({
      officialUrl: ' https://mda.example ', licence: ' MIT ', package: '  '
    })).toMatchObject({ officialUrl: 'https://mda.example', licence: 'MIT', package: '' });
  });

  it.each([
    undefined, null, {},
    {
      officialUrl: 42, systems: 'linux', price: '12 €', licence: null, package: []
    },
    { systems: undefined }
  ])('gives each fact empty for %p', values => {
    expect(toFactFields(values)).toEqual({
      officialUrl: '', systems: '{}', price: '', licence: '', package: ''
    });
  });
});
