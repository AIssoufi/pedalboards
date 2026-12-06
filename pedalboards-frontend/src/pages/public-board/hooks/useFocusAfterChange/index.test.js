// Dependencies
import { renderHook } from '@testing-library/react';

// Hooks
import useFocusAfterChange from '.';

/**
 * Renders the hook with a button in the page as its element.
 *
 * @param {unknown} changeCount - The first count of the changes.
 * @returns {{ button: HTMLButtonElement, rerender: Function }} The button and the rerender.
 */
const renderWithButton = (changeCount) => {
  const button = document.createElement('button');
  document.body.append(button);
  const { rerender } = renderHook(({ count }) => {
    const ref = useFocusAfterChange(count);
    ref.current = button;
    return ref;
  }, { initialProps: { count: changeCount } });
  return { button, rerender };
};

describe('useFocusAfterChange', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('leaves the focus alone before the first change', () => {
    const { button } = renderWithButton(0);

    expect(document.activeElement).not.toBe(button);
  });

  it('focuses the element that a change brought', () => {
    const { button } = renderWithButton(2);

    expect(document.activeElement).toBe(button);
  });

  it('focuses the element again at each change, and not on a render without one', () => {
    const { button, rerender } = renderWithButton(0);

    rerender({ count: 1 });
    expect(document.activeElement).toBe(button);

    button.blur();
    rerender({ count: 1 });
    expect(document.activeElement).not.toBe(button);

    rerender({ count: 2 });
    expect(document.activeElement).toBe(button);
  });

  it.each([['no count', undefined], ['a count that is not a number', '3'], ['a negative count', -1], ['a fraction', 1.5]])('leaves the focus alone with %s', (description, count) => {
    const { button } = renderWithButton(count);

    expect(document.activeElement).not.toBe(button);
  });
});
