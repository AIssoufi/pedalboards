// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import FiltersSheet from '.';

const getTrigger = () => screen.getByRole('button', { name: /^Filters/ });
const getSheet = () => document.querySelector('dialog.filters-sheet');
const isSheetOpen = () => getSheet().hasAttribute('open');

/**
 * Renders the sheet with a checkbox as its filters.
 *
 * @param {Object} [props] - Props of the sheet.
 */
const renderSheet = props => render(
  <FiltersSheet {...props}>
    <label>
      <input type="checkbox" />
      MDA
    </label>
  </FiltersSheet>
);

/** Opens the sheet from its button. */
const openSheet = () => fireEvent.click(getTrigger());

describe('its button', () => {
  it('opens a dialog that it controls', () => {
    renderSheet();

    expect(getTrigger().getAttribute('aria-haspopup')).toBe('dialog');
    expect(getTrigger().getAttribute('aria-controls')).toBe(getSheet().id);
    expect(getTrigger().getAttribute('aria-expanded')).toBe('false');
    expect(isSheetOpen()).toBe(false);
  });

  it('shows the number of filters on, in its badge and its name', () => {
    renderSheet({ activeCount: 2 });

    expect(getTrigger().getAttribute('aria-label')).toBe('Filters (2 on)');
    expect(getTrigger().querySelector('.filters-sheet-badge').textContent).toBe('2');
  });

  it.each([0, -1, 'two', undefined])('shows no badge for %j filters on', (activeCount) => {
    renderSheet({ activeCount });

    expect(getTrigger().getAttribute('aria-label')).toBe('Filters');
    expect(getTrigger().querySelector('.filters-sheet-badge')).toBeNull();
  });
});

describe('the sheet', () => {
  it('opens as a dialog titled "Filters", holding the filters', () => {
    renderSheet();

    openSheet();

    expect(isSheetOpen()).toBe(true);
    expect(getTrigger().getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('dialog', { name: 'Filters' })).toBe(getSheet());
    expect(screen.getByRole('checkbox', { name: 'MDA' })).toBeDefined();
  });

  it('opens as a modal where the browser can', () => {
    const showModal = vi.fn(function open() { this.setAttribute('open', ''); });
    HTMLElement.prototype.showModal = showModal;
    renderSheet();

    openSheet();

    expect(showModal).toHaveBeenCalledTimes(1);
    delete HTMLElement.prototype.showModal;
  });

  it.each([
    ['its cross', () => fireEvent.click(screen.getByRole('button', { name: 'Close filters' }))],
    ['the button of the results', () => fireEvent.click(screen.getByRole('button', { name: 'Show 12 results' }))],
    ['Escape', () => fireEvent.keyDown(screen.getByRole('checkbox'), { key: 'Escape' })],
    ['a click on its backdrop', () => fireEvent.click(getSheet())]
  ])('closes from %s, giving the focus back to its button', (_case, closeSheet) => {
    renderSheet({ showResultsText: 'Show 12 results' });
    openSheet();

    closeSheet();

    expect(isSheetOpen()).toBe(false);
    expect(getTrigger().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(getTrigger());
  });

  it('stays open on a click inside its panel and on other keys', () => {
    renderSheet();
    openSheet();

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.keyDown(screen.getByRole('checkbox'), { key: 'Enter' });

    expect(isSheetOpen()).toBe(true);
  });

  it('closes when the browser closes the dialog', () => {
    renderSheet();
    openSheet();

    getSheet().removeAttribute('open');
    fireEvent(getSheet(), new Event('close'));

    expect(getTrigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('reads "Show results" without a text', () => {
    renderSheet();
    openSheet();

    expect(screen.getByRole('button', { name: 'Show results' })).toBeDefined();
  });
});
