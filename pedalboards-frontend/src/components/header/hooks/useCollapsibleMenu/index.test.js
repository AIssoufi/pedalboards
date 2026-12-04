// Dependencies
import { act, renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { MemoryRouter, useNavigate } from 'react-router';

// Hooks
import useCollapsibleMenu from '.';

/**
 * Wraps the hook in a router that starts at the catalogue.
 *
 * @param {{ children: import('react').ReactNode }} props
 */
const RouterWrapper = ({ children }) => createElement(MemoryRouter, { initialEntries: ['/plugins'] }, children);

/** Renders the hook beside the navigation of the router, to change the page. */
const renderMenu = () => renderHook(() => ({ menu: useCollapsibleMenu(), navigate: useNavigate() }), {
  wrapper: RouterWrapper
});

/**
 * Builds the click event of an element.
 *
 * @param {Element} target - Element clicked.
 * @returns {{ target: Element }} The event, as the handler reads it.
 */
const clickOn = target => ({ target });

it('starts closed, with a ref for the button', () => {
  const { result } = renderMenu();

  expect(result.current.menu.isOpen).toBe(false);
  expect(result.current.menu.buttonRef).toEqual({ current: null });
});

it('opens and closes with toggle', () => {
  const { result } = renderMenu();

  act(() => result.current.menu.toggle());
  expect(result.current.menu.isOpen).toBe(true);

  act(() => result.current.menu.toggle());
  expect(result.current.menu.isOpen).toBe(false);
});

it('closes on a click inside a link, and only there', () => {
  const { result } = renderMenu();
  const link = document.createElement('a');
  link.href = '/plugins';
  act(() => result.current.menu.toggle());

  act(() => result.current.menu.closeOnLinkClick(clickOn(document.createElement('div'))));
  expect(result.current.menu.isOpen).toBe(true);

  act(() => result.current.menu.closeOnLinkClick(clickOn(link)));
  expect(result.current.menu.isOpen).toBe(false);
});

it('closes on Escape, focusing the button, and stops listening once closed', () => {
  const { result } = renderMenu();
  const button = document.createElement('button');
  document.body.append(button);
  result.current.menu.buttonRef.current = button;
  const removeListener = vi.spyOn(document, 'removeEventListener');
  act(() => result.current.menu.toggle());

  act(() => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  });

  expect(result.current.menu.isOpen).toBe(false);
  expect(document.activeElement).toBe(button);
  expect(removeListener).toHaveBeenCalledWith('keydown', expect.any(Function));
  button.remove();
});

it('closes on Escape without a button to focus', () => {
  const { result } = renderMenu();
  act(() => result.current.menu.toggle());

  act(() => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  });

  expect(result.current.menu.isOpen).toBe(false);
});

it('closes when the page changes, and stays closed on coming back', () => {
  const { result } = renderMenu();
  act(() => result.current.menu.toggle());

  act(() => {
    result.current.navigate('/plugin/2');
  });
  expect(result.current.menu.isOpen).toBe(false);

  act(() => {
    result.current.navigate('/plugins');
  });
  expect(result.current.menu.isOpen).toBe(false);
});

it('closes when the Back button returns to a page shown before', () => {
  const { result } = renderMenu();
  act(() => {
    result.current.navigate('/plugin/2');
  });
  act(() => result.current.menu.toggle());

  act(() => {
    result.current.navigate(-1);
  });

  expect(result.current.menu.isOpen).toBe(false);
});
