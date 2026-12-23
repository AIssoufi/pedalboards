// Dependencies
import { render, screen } from '@testing-library/react';

// Components
import InstallLine from '.';

// Constants
import {
  MISSING_TEXT, MISSING_TITLE, NO_OFFICIAL_PAGE_TEXT, UNKNOWN_PRICE_TEXT, UNKNOWN_SYSTEMS_TEXT
} from './constants';

const PLUGIN = {
  _id: 'c-autofilter',
  label: 'AutoFilter',
  brand: 'CAPS',
  systems: { macos: ['ladspa'], linux: ['ladspa', 'lv2'] },
  price: 'free',
  officialUrl: 'https://www.quitte.de/dsp/caps.html'
};

/**
 * Renders the line in its list.
 *
 * @param {import('.').InstallLineProps} [props] - Props of the line.
 * @returns {HTMLElement} The line.
 */
const renderLine = (props) => {
  render(<ul><InstallLine {...props} /></ul>);

  return document.querySelector('.install-line');
};

const getText = selector => document.querySelector(selector)?.textContent ?? null;
const getSystems = () => [...document.querySelectorAll('.install-line-systems li')].map(row => row.textContent);

describe('InstallLine', () => {
  it('shows the plugin, its brand, its systems with their formats, its price and its official page', () => {
    renderLine({ plugin: PLUGIN });

    expect(getText('.install-line-name')).toBe('AutoFilter');
    expect(getText('.install-line-origin')).toBe('CAPS');
    expect(getSystems()).toEqual(['Linux: LV2, LADSPA', 'macOS: LADSPA']);
    expect(getText('.install-line-systems > .visually-hidden')).toBe('Runs on');
    expect(getText('.install-line-price')).toBe('Free');
    expect(document.querySelector('.install-line-unknown')).toBeNull();
  });

  it('opens the official page in a new tab, whose site the name of the link says', () => {
    renderLine({ plugin: PLUGIN });
    const link = screen.getByRole('link', { name: 'Official page of AutoFilter, quitte.de, opens in a new tab' });

    expect(link.getAttribute('href')).toBe('https://www.quitte.de/dsp/caps.html');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(getText('.install-line-site')).toBe('quitte.de');
    expect(document.querySelector('.install-line-site').getAttribute('aria-hidden')).toBe('true');
  });

  it('says that a plugin is paid', () => {
    renderLine({ plugin: { ...PLUGIN, price: 'paid' } });

    expect(getText('.install-line-price')).toBe('Paid');
  });

  it('names the download of a plugin alone in it, in place of the brand', () => {
    const line = renderLine({
      plugin: PLUGIN, packageName: 'MDA', packageCount: 1, isPackageStart: true, isPackageEnd: true
    });

    expect(getText('.install-line-origin')).toBe('In the MDA download');
    expect(getText('.install-line-package')).toBeNull();
    expect(line.className).toBe('install-line');
  });

  it.each([
    ['first', { isPackageStart: true }, 'install-line is-grouped is-group-start', 'Guitarix: one download for these 3 plugins'],
    ['middle', {}, 'install-line is-grouped', null],
    ['last', { isPackageEnd: true }, 'install-line is-grouped is-group-end', null]
  ])('draws its part of the frame as the %s plugin of a download', (place, props, className, head) => {
    const line = renderLine({ plugin: PLUGIN, packageName: 'Guitarix', packageCount: 3, ...props });

    expect(line.className).toBe(className);
    expect(getText('.install-line-package')).toBe(head);
    expect(getText('.install-line-origin')).toBe('CAPS');
  });

  it('frames a download from two plugins on', () => {
    expect(renderLine({ plugin: PLUGIN, packageName: 'Guitarix', packageCount: 2 }).className)
      .toBe('install-line is-grouped');
  });

  it.each([
    ['missing', {}],
    ['null', { systems: null, price: null, officialUrl: null, brand: null, label: null }],
    ['empty', { systems: {}, price: '', officialUrl: '', brand: '  ', label: ' ' }],
    ['of another type', { systems: 'linux', price: 0, officialUrl: 12, brand: {}, label: [] }],
    ['not known values', { systems: { amiga: ['mod'] }, price: 'cheap', officialUrl: 'not an address' }]
  ])('says which facts are unknown when they are %s', (description, facts) => {
    renderLine({ plugin: { _id: 'x', ...facts } });

    expect(getText('.install-line-name')).toBe('Unnamed plugin');
    expect(getText('.install-line-origin')).toBeNull();
    expect(getText('.install-line-systems')).toBe(UNKNOWN_SYSTEMS_TEXT);
    expect(getText('.install-line-price')).toBe(UNKNOWN_PRICE_TEXT);
    expect(getText('.install-line-page')).toBe(NO_OFFICIAL_PAGE_TEXT);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it.each(['javascript:alert(1)', 'data:text/html,x', 'ftp://quitte.de/caps'])('never links to %s', (officialUrl) => {
    renderLine({ plugin: { ...PLUGIN, officialUrl } });

    expect(screen.queryByRole('link')).toBeNull();
    expect(getText('.install-line-page')).toBe(NO_OFFICIAL_PAGE_TEXT);
  });

  it.each([['no prop', {}], ['no plugin', { plugin: null }]])('says that the pedal is not in the catalogue with %s', (description, props) => {
    renderLine(props);

    expect(getText('.install-line-name')).toBe(MISSING_TITLE);
    expect(getText('.install-line-origin')).toBe(MISSING_TEXT);
    expect(document.querySelector('.install-line-price')).toBeNull();
  });
});
