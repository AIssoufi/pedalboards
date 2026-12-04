// Dependencies
import { render, screen } from '@testing-library/react';

// Components
import InfoBoxes from '.';

const URI = 'http://moddevices.com/plugins/caps/AutoFilter';
const SOURCE_URL = 'http://quitte.de/dsp/caps.html#AutoFilter';

// Pairs each term of the list with its description
const readBoxes = () => [...document.querySelectorAll('.info-box')]
  .map(box => [box.querySelector('dt').textContent, box.querySelector('dd').textContent]);

it('shows the identifier as text and the source as a link named by its site', () => {
  render(<InfoBoxes uri={URI} sourceUrl={SOURCE_URL} />);
  const link = screen.getByRole('link', { name: 'quitte.de' });

  expect(readBoxes()).toEqual([['Plugin identifier', URI], ['Source', 'quitte.de']]);
  expect(link.getAttribute('href')).toBe(SOURCE_URL);
  expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  expect(screen.queryByRole('link', { name: URI })).toBeNull();
});

it('shows how many pedalboards use the plugin', () => {
  render(<InfoBoxes pedalboardCount={42} />);

  expect(readBoxes()).toEqual([['Pedalboards using it', '42']]);
});

it.each([
  [{ uri: '   ', sourceUrl: SOURCE_URL }, ['Source']],
  [{ uri: URI, sourceUrl: '' }, ['Plugin identifier']],
  [{ uri: URI, pedalboardCount: 0 }, ['Plugin identifier']],
  [{ uri: URI, pedalboardCount: '3' }, ['Plugin identifier']]
])('leaves out the facts that are not known, for %j', (props, expected) => {
  render(<InfoBoxes {...props} />);

  expect(readBoxes().map(([term]) => term)).toEqual(expected);
});

it.each([{}, { uri: null, sourceUrl: null, pedalboardCount: -1 }])('renders nothing without a fact, for %j', (props) => {
  const { container } = render(<InfoBoxes {...props} />);

  expect(container.innerHTML).toBe('');
});
