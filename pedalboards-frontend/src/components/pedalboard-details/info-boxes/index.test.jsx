// Dependencies
import { render, screen } from '@testing-library/react';

// Components
import InfoBoxes from '.';

const URI = 'http://moddevices.com/plugins/caps/AutoFilter';

// Pairs each term of the list with its description
const readBoxes = () => [...document.querySelectorAll('.info-box')]
  .map(box => [box.querySelector('dt').textContent, box.querySelector('dd').textContent]);

it('shows the identifier as text, never as a link', () => {
  render(<InfoBoxes uri={URI} />);

  expect(readBoxes()).toEqual([['Plugin identifier', URI]]);
  expect(screen.queryByRole('link')).toBeNull();
});

it('shows how many pedalboards use the plugin', () => {
  render(<InfoBoxes pedalboardCount={42} />);

  expect(readBoxes()).toEqual([['Pedalboards using it', '42']]);
});

it.each([
  [{ uri: '   ', pedalboardCount: 3 }, ['Pedalboards using it']],
  [{ uri: URI, pedalboardCount: 0 }, ['Plugin identifier']],
  [{ uri: URI, pedalboardCount: '3' }, ['Plugin identifier']]
])('leaves out the facts that are not known, for %j', (props, expected) => {
  render(<InfoBoxes {...props} />);

  expect(readBoxes().map(([term]) => term)).toEqual(expected);
});

it.each([{}, { uri: null, pedalboardCount: -1 }])('renders nothing without a fact, for %j', (props) => {
  const { container } = render(<InfoBoxes {...props} />);

  expect(container.innerHTML).toBe('');
});
