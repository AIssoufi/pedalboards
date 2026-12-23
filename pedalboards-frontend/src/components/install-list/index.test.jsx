// Dependencies
import { render, screen, within } from '@testing-library/react';

// Components
import InstallList from '.';

// Constants
import {
  ERROR_TEXT, INSTALL_LIST_ID, INSTALL_LIST_TITLE, INTRO_TEXT, LOADING_TEXT
} from './constants';
import { MISSING_TITLE } from './install-line/constants';

const WAH = { _id: 'wah', label: 'Wah', package: 'Guitarix' };
const GATE = { _id: 'gate', label: 'Gate', package: null };
const DELAY = { _id: 'delay', label: 'Delay', package: 'Guitarix' };
const PLUGINS = [GATE, DELAY, WAH];
const IDS = ['wah', 'gate', 'delay'];

const getSection = () => screen.getByRole('region', { name: INSTALL_LIST_TITLE });
const getLineNames = () => [...document.querySelectorAll('.install-line-name')].map(name => name.textContent);

describe('InstallList', () => {
  it('is a section named by its heading, with a real list of one line per plugin', () => {
    render(<InstallList ids={IDS} plugins={PLUGINS} className="board-page-install" />);

    expect(within(getSection()).getByRole('heading', { level: 2, name: INSTALL_LIST_TITLE })).toBeDefined();
    expect(getSection().id).toBe(INSTALL_LIST_ID);
    expect(getSection().className).toBe('install-list board-page-install');
    expect(within(getSection()).getByText(INTRO_TEXT)).toBeDefined();
    expect(within(getSection()).getAllByRole('list')[0].getAttribute('aria-busy')).toBe('false');
    expect(getLineNames()).toEqual(['Wah', 'Delay', 'Gate']);
  });

  it('names a download once, above its plugins', () => {
    render(<InstallList ids={IDS} plugins={PLUGINS} />);

    expect([...document.querySelectorAll('.install-line-package')].map(head => head.textContent))
      .toEqual(['Guitarix: one download for these 2 plugins']);
  });

  it('keeps a line for a pedal that is not in the catalogue', () => {
    render(<InstallList ids={['wah', 'gone', 'gate']} plugins={PLUGINS} missingIds={['gone']} />);

    expect(getLineNames()).toEqual(['Wah', MISSING_TITLE, 'Gate']);
  });

  it('shows its list when no pedal is in the catalogue', () => {
    render(<InstallList ids={['gone']} missingIds={['gone']} />);

    expect(getLineNames()).toEqual([MISSING_TITLE]);
  });

  it('keeps the lines already there while a new pedal loads, and is busy', () => {
    render(<InstallList ids={IDS} plugins={[WAH, GATE]} isLoading />);

    expect(getLineNames()).toEqual(['Wah', 'Gate']);
    expect(within(getSection()).getAllByRole('list')[0].getAttribute('aria-busy')).toBe('true');
  });

  it('says that the list comes while no pedal is there', () => {
    render(<InstallList ids={IDS} isLoading />);

    expect(within(getSection()).getByText(LOADING_TEXT)).toBeDefined();
    expect(within(getSection()).queryByText(INTRO_TEXT)).toBeNull();
    expect(within(getSection()).queryByRole('list')).toBeNull();
  });

  it.each([
    ['no pedal is there', []], ['some pedals are there', [WAH, GATE]]
  ])('shows no list after a failure when %s', (description, plugins) => {
    render(<InstallList ids={IDS} plugins={plugins} hasFailed />);

    expect(within(getSection()).getByText(ERROR_TEXT)).toBeDefined();
    expect(within(getSection()).queryByText(INTRO_TEXT)).toBeNull();
    expect(within(getSection()).queryByRole('list')).toBeNull();
  });

  it.each([
    ['no prop', {}],
    ['an empty chain', { ids: [], plugins: PLUGINS }],
    ['an empty chain that loads', { ids: [], isLoading: true }],
    ['an empty chain that failed', { ids: [], hasFailed: true }]
  ])('shows nothing with %s', (description, props) => {
    const { container } = render(<InstallList {...props} />);

    expect(container.childElementCount).toBe(0);
  });
});
