// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import DetailsActions from '.';

const NO_OFFICIAL_PAGE_SENTENCE = 'No official page is known for this plugin.';

it('toggles the favourite and the comparison', () => {
  const onFavouriteToggle = vi.fn();
  const onCompareToggle = vi.fn();
  render(<DetailsActions onFavouriteToggle={onFavouriteToggle} onCompareToggle={onCompareToggle} />);

  fireEvent.click(screen.getByRole('button', { name: 'Favourite' }));
  fireEvent.click(screen.getByRole('button', { name: 'Compare' }));

  expect(onFavouriteToggle).toHaveBeenCalledTimes(1);
  expect(onCompareToggle).toHaveBeenCalledTimes(1);
});

it.each([
  [{ isFavourite: true, isCompared: false }, ['true', 'false']],
  [{ isFavourite: false, isCompared: true }, ['false', 'true']],
  [{ isFavourite: 'yes', isCompared: 1 }, ['false', 'false']]
])('presses the buttons of %j', (states, expected) => {
  render(<DetailsActions {...states} onFavouriteToggle={() => {}} onCompareToggle={() => {}} />);

  expect([
    screen.getByRole('button', { name: 'Favourite' }).getAttribute('aria-pressed'),
    screen.getByRole('button', { name: 'Compare' }).getAttribute('aria-pressed')
  ]).toEqual(expected);
});

it('shows only the buttons that have a handler', () => {
  render(<DetailsActions onCompareToggle={() => {}} />);

  expect(screen.queryByRole('button', { name: 'Favourite' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Compare' })).toBeDefined();
});

it.each([{}, { onFavouriteToggle: 'toggle', onCompareToggle: null, onBoardToggle: 1 }])('shows no button without a handler, for %j', (props) => {
  render(<DetailsActions {...props} />);

  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getByText(NO_OFFICIAL_PAGE_SENTENCE)).toBeDefined();
});

describe('official page', () => {
  it('opens in a new tab, from a link that its sentence describes', () => {
    render(<DetailsActions officialUrl="http://www.quitte.de/dsp/caps.html#AutoFilter" />);
    const link = screen.getByRole('link', { name: 'Official page' });

    expect(link.getAttribute('href')).toBe('http://www.quitte.de/dsp/caps.html#AutoFilter');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(document.getElementById(link.getAttribute('aria-describedby')).textContent).toBe('Opens quitte.de in a new tab.');
    expect(screen.queryByText(NO_OFFICIAL_PAGE_SENTENCE)).toBeNull();
  });

  it('names the download after the site, in the same description of the link', () => {
    render(<DetailsActions officialUrl="https://gitlab.com/drobilla/fomp" packageName=" Fomp " />);

    expect(screen.getByRole('link', {
      name: 'Official page', description: 'Opens gitlab.com in a new tab. In the Fomp download.'
    })).toBeDefined();
  });

  it('names the download of a plugin without an official page', () => {
    render(<DetailsActions packageName="CAPS" />);

    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText(`${NO_OFFICIAL_PAGE_SENTENCE} In the CAPS download.`)).toBeDefined();
  });

  it.each([undefined, null, '', '   ', 42])('names its site alone for a download of %j', (packageName) => {
    render(<DetailsActions officialUrl="https://abgate.sourceforge.io/" packageName={packageName} />);

    expect(screen.getByRole('link', {
      name: 'Official page', description: 'Opens abgate.sourceforge.io in a new tab.'
    })).toBeDefined();
  });

  it('comes first, then its sentence, then the buttons', () => {
    const { container } = render(
      <DetailsActions
        officialUrl="http://quitte.de"
        onBoardToggle={() => {}}
        onFavouriteToggle={() => {}}
        onCompareToggle={() => {}}
      />
    );

    expect([...container.querySelector('.details-actions').children].map(child => child.textContent)).toEqual([
      'Official page', 'Opens quitte.de in a new tab.', 'Add to my pedalboard', 'Favourite', 'Compare'
    ]);
  });

  it.each([undefined, null, '', 'javascript:alert(1)', 'quitte.de'])('is said missing, without a link, for %j', (officialUrl) => {
    render(<DetailsActions officialUrl={officialUrl} onBoardToggle={() => {}} />);

    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText(NO_OFFICIAL_PAGE_SENTENCE)).toBeDefined();
  });
});

describe('pedalboard', () => {
  it('puts the plugin on the board from the first button, a secondary action', () => {
    const onBoardToggle = vi.fn();
    render(<DetailsActions onBoardToggle={onBoardToggle} onFavouriteToggle={() => {}} onCompareToggle={() => {}} />);

    const buttons = screen.getAllByRole('button');
    expect(buttons.map(button => button.textContent)).toEqual(['Add to my pedalboard', 'Favourite', 'Compare']);
    expect(buttons[0].classList.contains('board-button-secondary')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Add to my pedalboard', pressed: false }));

    expect(onBoardToggle).toHaveBeenCalledTimes(1);
  });

  it('reads "On your board" once the plugin is on it', () => {
    render(<DetailsActions isOnBoard onBoardToggle={() => {}} />);

    expect(screen.getByRole('button', { name: 'On your board', pressed: true })).toBeDefined();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('shows no board button with a handler that is not a function', () => {
    render(<DetailsActions onBoardToggle="toggle" onCompareToggle={() => {}} />);

    expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(['Compare']);
  });
});
