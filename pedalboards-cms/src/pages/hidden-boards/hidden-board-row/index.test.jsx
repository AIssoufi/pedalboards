// Utils
import { render } from '../../../test-utils';

// Components
import HiddenBoardRow from '.';

const ROW = {
  slug: 'k7mq2x9pa4re',
  name: 'Funky wah rig',
  authorName: 'Léa Martin',
  authorEmail: 'lea.martin@example.com',
  reason: 'Its name insults another member.',
  hiddenAt: '2026-11-14T11:00:00.000Z',
  hiddenDay: '14 November',
  href: 'https://pedalboards.issoufi.fr/b/k7mq2x9pa4re',
  openLabel: 'Open Funky wah rig on the site (new tab)'
};

// Renders the row in its table, as the page does
const renderRow = row => render(
  <table>
    <tbody>
      <HiddenBoardRow row={row} />
    </tbody>
  </table>
);

describe('HiddenBoardRow', () => {
  it('shows the board, its author, the reason and the day it was hidden', () => {
    const { container } = renderRow(ROW);

    expect(container.querySelector('th[scope="row"]').textContent).toBe('Funky wah rig');
    expect(container.querySelector('.hidden-board-row-author').textContent).toBe('Léa Martin');
    expect(container.querySelector('.hidden-board-row-detail').textContent).toBe('lea.martin@example.com');
    expect(container.querySelector('.hidden-board-row-reason').textContent).toBe('Its name insults another member.');

    const time = container.querySelector('time');
    expect(time.textContent).toBe('14 November');
    expect(time.getAttribute('datetime')).toBe('2026-11-14T11:00:00.000Z');
  });

  it('opens the page of the board on the site in a new tab, named after the board', () => {
    const { container } = renderRow(ROW);

    const link = container.querySelector('a');
    expect(link.textContent).toBe('Open');
    expect(link.getAttribute('href')).toBe('https://pedalboards.issoufi.fr/b/k7mq2x9pa4re');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link.getAttribute('aria-label')).toBe('Open Funky wah rig on the site (new tab)');
    expect(link.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  });

  it('leaves out the email that stands for the name, and the day it cannot read', () => {
    const { container } = renderRow({
      ...ROW, authorName: 'lea@example.com', authorEmail: '', hiddenAt: '', hiddenDay: ''
    });

    expect(container.querySelector('.hidden-board-row-author').textContent).toBe('lea@example.com');
    expect(container.querySelector('.hidden-board-row-detail')).toBeNull();
    expect(container.querySelector('time')).toBeNull();
    expect(container.querySelectorAll('td')).toHaveLength(4);
  });

  it.each([undefined, null])('draws nothing for the row %j', (row) => {
    const { container } = renderRow(row);

    expect(container.querySelector('tr')).toBeNull();
  });
});
