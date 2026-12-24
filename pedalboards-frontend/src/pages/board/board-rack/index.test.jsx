// Dependencies
import {
  act, fireEvent, render, screen
} from '@testing-library/react';

// Services
import { PedalboardService } from '../../../services';

// Components
import BoardRack from '.';

// Constants
import { RETRY_TEXT } from '../../../components/load-error/constants';
import {
  FILTER_LABEL, RACK_ERROR_TEXT, RACK_HEADING, RACK_LOADING_TEXT
} from './constants';

const EMPTY_CATALOGUE_TEXT = 'No plugins in the catalogue yet.';
const PLUGINS = [
  { _id: 'abgate', label: 'abGate', brand: 'abGate', categories: ['Dynamics'] },
  { _id: 'cs-chorus-1', label: 'CS Chorus 1', brand: 'CAPS', categories: ['Modulator'] },
  { _id: 'cs-chorus-2', label: 'CS Chorus 2', brand: 'CAPS', categories: ['Modulator'] }
];

// Lets the answer of the request reach the rack
const flushAnswers = () => act(async () => {});

const getItemTitles = () => [...document.querySelectorAll('.rack-item-title')].map(title => title.textContent);
const getStatus = () => screen.getAllByRole('status')[0].textContent;
const filter = text => fireEvent.change(screen.getByRole('searchbox', { name: FILTER_LABEL }), { target: { value: text } });

afterEach(() => {
  vi.restoreAllMocks();
});

describe('BoardRack', () => {
  it('is a region named by its heading, which lists the catalogue once loaded', async () => {
    vi.spyOn(PedalboardService, 'findPlugins').mockResolvedValue({ data: PLUGINS });
    render(<BoardRack />);

    expect(screen.getByRole('region', { name: RACK_HEADING })).toBeDefined();
    expect(screen.getByText(RACK_LOADING_TEXT)).toBeDefined();

    await flushAnswers();

    expect(getItemTitles()).toEqual(['abGate', 'CS Chorus 1', 'CS Chorus 2']);
    expect(getStatus()).toBe('');
  });

  it('marks the plugins of the board', async () => {
    vi.spyOn(PedalboardService, 'findPlugins').mockResolvedValue({ data: PLUGINS });
    render(<BoardRack boardIds={['cs-chorus-1']} />);
    await flushAnswers();

    expect(screen.getByRole('button', { name: 'Add CS Chorus 1 to the chain' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Add abGate to the chain' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('gives the id and the title of a plugin to add or take out', async () => {
    vi.spyOn(PedalboardService, 'findPlugins').mockResolvedValue({ data: PLUGINS });
    const onToggle = vi.fn();
    render(<BoardRack onToggle={onToggle} />);
    await flushAnswers();

    fireEvent.click(screen.getByRole('button', { name: 'Add abGate to the chain' }));

    expect(onToggle).toHaveBeenCalledWith({ id: 'abgate', title: 'abGate' });
  });

  it('filters the rack by name, brand or category, and reads how many match', async () => {
    vi.spyOn(PedalboardService, 'findPlugins').mockResolvedValue({ data: PLUGINS });
    render(<BoardRack />);
    await flushAnswers();

    filter('chorus');

    expect(getItemTitles()).toEqual(['CS Chorus 1', 'CS Chorus 2']);
    expect(getStatus()).toBe('2 plugins match');

    filter('dynamics');

    expect(getItemTitles()).toEqual(['abGate']);
    expect(getStatus()).toBe('1 plugin matches');
  });

  it('says when no plugin matches the filter', async () => {
    vi.spyOn(PedalboardService, 'findPlugins').mockResolvedValue({ data: PLUGINS });
    render(<BoardRack />);
    await flushAnswers();

    filter(' fuzz ');

    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByText('No plugin matches "fuzz".')).toBeDefined();
    expect(screen.queryByText(EMPTY_CATALOGUE_TEXT)).toBeNull();
    expect(getStatus()).toBe('0 plugins match');
  });

  it('says when the catalogue has no plugin', async () => {
    vi.spyOn(PedalboardService, 'findPlugins').mockResolvedValue({ data: [] });
    render(<BoardRack />);
    await flushAnswers();

    expect(screen.getByText(EMPTY_CATALOGUE_TEXT)).toBeDefined();
  });

  it('does not say that the catalogue is empty while the rack loads', () => {
    vi.spyOn(PedalboardService, 'findPlugins').mockReturnValue(new Promise(() => {}));
    render(<BoardRack />);

    expect(screen.queryByText(EMPTY_CATALOGUE_TEXT)).toBeNull();
  });

  it('reports a rack that could not load', async () => {
    vi.spyOn(PedalboardService, 'findPlugins').mockRejectedValue(new Error('Network'));
    render(<BoardRack />);
    await flushAnswers();

    expect(screen.getByRole('alert').textContent).toBe('Could not load the rack. Check your connection and try again.');
    expect(screen.queryByText(EMPTY_CATALOGUE_TEXT)).toBeNull();
  });

  it('asks for the rack again from the button of the failure, and keeps the focus in it', async () => {
    vi.spyOn(PedalboardService, 'findPlugins').mockRejectedValue(new Error('Network'));
    render(<BoardRack />);
    await flushAnswers();
    const retry = async () => {
      fireEvent.click(screen.getByRole('button', { name: RETRY_TEXT }));
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.getByText(RACK_LOADING_TEXT)).toBeDefined();
      await flushAnswers();
    };

    await retry();
    expect(screen.getByRole('alert').textContent).toBe(RACK_ERROR_TEXT);

    PedalboardService.findPlugins.mockResolvedValue({ data: PLUGINS });
    await retry();

    expect(screen.queryByRole('alert')).toBeNull();
    expect(getItemTitles()).toEqual(['abGate', 'CS Chorus 1', 'CS Chorus 2']);
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: RACK_HEADING }));
    expect(PedalboardService.findPlugins).toHaveBeenCalledTimes(3);
  });

  it('takes board ids that are not a list as an empty board', async () => {
    vi.spyOn(PedalboardService, 'findPlugins').mockResolvedValue({ data: PLUGINS });
    render(<BoardRack boardIds="abgate" />);
    await flushAnswers();

    expect(screen.queryAllByRole('button', { pressed: true })).toHaveLength(0);
    expect(screen.getAllByRole('button', { pressed: false })).toHaveLength(PLUGINS.length);
  });
});
