// Dependencies
import {
  act, fireEvent, render, screen
} from '@testing-library/react';
import {
  Link, MemoryRouter, Route, Routes
} from 'react-router';

// Hooks
import useMenu from '.';

/** Button and menu of three items, with a link to another page outside them. */
const Harness = () => {
  const {
    isOpen, buttonRef, menuRef, onButtonClick, onButtonKeyDown, onMenuKeyDown
  } = useMenu();

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        onClick={onButtonClick}
        onKeyDown={onButtonKeyDown}
      >
        Account
      </button>
      {isOpen && (
        // eslint-disable-next-line jsx-a11y-x/interactive-supports-focus -- its items take the focus
        <div ref={menuRef} role="menu" onKeyDown={onMenuKeyDown}>
          <button type="button" role="menuitem" tabIndex={-1}>One</button>
          <button type="button" role="menuitem" tabIndex={-1}>Two</button>
          <button type="button" role="menuitem" tabIndex={-1}>Three</button>
        </div>
      )}
      <Link to="/other">Other page</Link>
      <p>Outside</p>
    </>
  );
};

const renderHarness = () => render(
  <MemoryRouter initialEntries={['/plugins']}>
    <Routes>
      <Route path="*" element={<Harness />} />
    </Routes>
  </MemoryRouter>
);

const getButton = () => screen.getByRole('button', { name: 'Account' });
const getItem = name => screen.getByRole('menuitem', { name });
const pressInMenu = key => fireEvent.keyDown(document.activeElement, { key });

it('opens on a click with the focus on the first item, and closes on a second click', () => {
  renderHarness();

  fireEvent.click(getButton());

  expect(getButton().getAttribute('aria-expanded')).toBe('true');
  expect(document.activeElement).toBe(getItem('One'));
  fireEvent.click(getButton());
  expect(screen.queryByRole('menu')).toBeNull();
});

it.each([
  ['ArrowDown', 'One'],
  ['ArrowUp', 'Three']
])('opens on %s with the focus on %s', (key, name) => {
  renderHarness();

  fireEvent.keyDown(getButton(), { key });

  expect(document.activeElement).toBe(getItem(name));
});

it('ignores the other keys on the button', () => {
  renderHarness();

  fireEvent.keyDown(getButton(), { key: 'a' });

  expect(screen.queryByRole('menu')).toBeNull();
});

it('focuses an item at once when the arrows open a menu already open', () => {
  renderHarness();
  fireEvent.click(getButton());

  fireEvent.keyDown(getButton(), { key: 'ArrowUp' });

  expect(document.activeElement).toBe(getItem('Three'));
});

it('goes round the items with the arrows, and reaches the ends with Home and End', () => {
  renderHarness();
  fireEvent.click(getButton());

  pressInMenu('ArrowDown');
  expect(document.activeElement).toBe(getItem('Two'));
  pressInMenu('End');
  expect(document.activeElement).toBe(getItem('Three'));
  pressInMenu('ArrowDown');
  expect(document.activeElement).toBe(getItem('One'));
  pressInMenu('ArrowUp');
  expect(document.activeElement).toBe(getItem('Three'));
  pressInMenu('Home');
  expect(document.activeElement).toBe(getItem('One'));
  pressInMenu('x');
  expect(document.activeElement).toBe(getItem('One'));
});

it('closes on Escape and gives the focus back to the button, without reaching the document', () => {
  const documentKeyDown = vi.fn();
  document.addEventListener('keydown', documentKeyDown);
  renderHarness();
  fireEvent.click(getButton());

  pressInMenu('Escape');

  expect(screen.queryByRole('menu')).toBeNull();
  expect(document.activeElement).toBe(getButton());
  expect(documentKeyDown).not.toHaveBeenCalled();
  document.removeEventListener('keydown', documentKeyDown);
});

it('closes on Tab and leaves the focus to the browser', () => {
  renderHarness();
  fireEvent.click(getButton());

  pressInMenu('Tab');

  expect(screen.queryByRole('menu')).toBeNull();
  expect(document.activeElement).not.toBe(getButton());
});

it('closes on a press outside, and stays open on a press inside', () => {
  renderHarness();
  fireEvent.click(getButton());

  fireEvent.pointerDown(getItem('Two'));
  expect(screen.getByRole('menu')).toBeDefined();
  fireEvent.pointerDown(screen.getByText('Outside'));
  expect(screen.queryByRole('menu')).toBeNull();
});

it('closes on a new page', () => {
  renderHarness();
  fireEvent.click(getButton());

  act(() => {
    screen.getByRole('link', { name: 'Other page' }).click();
  });

  expect(screen.queryByRole('menu')).toBeNull();
});
