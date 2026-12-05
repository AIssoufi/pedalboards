// Utils
import { render } from '../../../test-utils';

// Components
import StatTiles from '.';

// Reads each tile as its name and its value
const readTiles = container => Array.from(
  container.querySelectorAll('.stat-tile'),
  tile => [tile.querySelector('dt').textContent, tile.querySelector('dd').textContent]
);

const readApiState = container => container.querySelector('.stat-tile-api').dataset.status;

describe('StatTiles', () => {
  it('shows the counts of the catalogue and an API that answers', () => {
    const { container } = render(
      <StatTiles pluginCount={50} brandCount={16} categoryCount={18} apiStatus="connected" />
    );

    expect(readTiles(container)).toEqual([
      ['Plugins', '50'], ['Brands', '16'], ['Categories', '18'], ['API', 'Connected']
    ]);
    expect(readApiState(container)).toBe('connected');
  });

  it('shows 0 for each count of an API that cannot be reached', () => {
    const { container } = render(<StatTiles apiStatus="unreachable" />);

    expect(readTiles(container)).toEqual([
      ['Plugins', '0'], ['Brands', '0'], ['Categories', '0'], ['API', 'Unreachable']
    ]);
    expect(readApiState(container)).toBe('unreachable');
  });

  it('waits for the counts while the API is checked', () => {
    const { container } = render(<StatTiles pluginCount={50} apiStatus="checking" />);

    expect(readTiles(container)).toEqual([
      ['Plugins', '…'], ['Brands', '…'], ['Categories', '…'], ['API', 'Checking']
    ]);
  });

  it('hides the LED of the state from screen readers', () => {
    const { container } = render(<StatTiles apiStatus="connected" />);

    expect(container.querySelector('.stat-tile-led').getAttribute('aria-hidden')).toBe('true');
  });

  it('reads an unknown state as checked', () => {
    const { container } = render(<StatTiles pluginCount={50} apiStatus="online" />);

    expect(readTiles(container).map(([, value]) => value)).toEqual(['…', '…', '…', 'Checking']);
  });

  it('shows 0 for counts that are not whole numbers', () => {
    const { container } = render(
      <StatTiles pluginCount="50" brandCount={-1} categoryCount={2.5} apiStatus="connected" />
    );

    expect(readTiles(container).map(([, value]) => value)).toEqual(['0', '0', '0', 'Connected']);
  });

  it('waits for the counts without props', () => {
    const { container } = render(<StatTiles />);

    expect(readTiles(container)[3]).toEqual(['API', 'Checking']);
  });
});
