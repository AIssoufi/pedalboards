// Dependencies
import { render, screen, within } from '@testing-library/react';

// Components
import StorageTable from '.';

// Text of each body row, cell by cell: its header, then its cells
const readRows = () => screen.getAllByRole('row').slice(1).map(row => [
  ...within(row).getAllByRole('rowheader'), ...within(row).getAllByRole('cell')
].map(cell => cell.textContent));

it('names the table, and lets the keyboard scroll it', () => {
  render(<StorageTable />);

  const region = screen.getByRole('region', { name: 'Cookies and browser storage of the site' });

  expect(region.getAttribute('tabindex')).toBe('0');
  expect(screen.getByRole('table', { name: 'Cookies and browser storage of the site' })).toBeDefined();
});

it('heads the five columns of the design', () => {
  render(<StorageTable />);

  expect(screen.getAllByRole('columnheader').map(header => header.textContent)).toEqual([
    'Name', 'Kind', 'What for', 'Kept', 'Needed'
  ]);
});

it('lists the cookies of the API and the keys that the site stores', () => {
  render(<StorageTable />);

  expect(readRows()).toEqual([
    ['__Secure-pb_session', 'Cookie', 'Keeps you signed in', '30 days after your last visit', 'Yes'],
    ['__Secure-pb.state', 'Cookie', 'Checks a sign-in with GitHub or Google', '5 minutes', 'Yes'],
    ['pb-theme', 'Browser storage', 'Remembers dark or light', 'Until you clear it', 'Yes'],
    [
      'pb-board, pb-favourites, pb-compare',
      'Browser storage',
      'Your board, favourites and comparison without an account',
      'Until you clear it',
      'Yes'
    ],
    [
      'pedalboards:stale-chunk-reload-time',
      'Tab storage',
      'Reloads the page once after an update of the site',
      'Until you close the tab',
      'Yes'
    ]
  ]);
});

it('lists no audience cookie, since the site measures no audience', () => {
  render(<StorageTable />);

  expect(screen.queryByText(/audience|visits/i)).toBeNull();
});
