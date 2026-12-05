// Dependencies
import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

// Constants
import { MOVE_OFFSETS } from '../../constants';

// Hooks
import useFocusAfterMove from '.';

const PEDALS = ['abgate', 'c-autofilter', 'rkr-distortion'];

/**
 * Swaps an item of a list with its neighbour, as the board does.
 *
 * @param {Object} params
 * @param {string[]} params.list - Items in their order.
 * @param {string} params.id - Item to move.
 * @param {number} params.offset - One of MOVE_OFFSETS.
 * @returns {string[]} The list after the move.
 */
const moveItem = ({ list, id, offset }) => {
  const index = list.indexOf(id);
  const moved = [...list];
  [moved[index], moved[index + offset]] = [moved[index + offset], moved[index]];
  return moved;
};

/**
 * One item of the list, with its two move buttons, as a slot of the chain.
 *
 * @param {Object} props
 * @param {string} props.id - Item.
 * @param {(move: { id: string, offset: number }) => void} props.onMove - Called to move it.
 */
const Item = ({ id, onMove }) => {
  const { earlierRef, laterRef, keepFocus } = useFocusAfterMove();
  const move = (offset) => {
    keepFocus(offset);
    onMove({ id, offset });
  };

  return (
    <li>
      <button type="button" ref={earlierRef} onClick={() => move(MOVE_OFFSETS.EARLIER)}>{`Move ${id} earlier`}</button>
      <button type="button" ref={laterRef} onClick={() => move(MOVE_OFFSETS.LATER)}>{`Move ${id} later`}</button>
    </li>
  );
};

/** A list keyed by id, as the chain: React moves the node of an item, which loses the focus. */
const List = () => {
  const [list, setList] = useState(PEDALS);

  return (
    <ul>
      {list.map(id => <Item key={id} id={id} onMove={move => setList(moveItem({ list, ...move }))} />)}
    </ul>
  );
};

const clickWithFocus = (name) => {
  const button = screen.getByRole('button', { name });
  button.focus();
  fireEvent.click(button);
  return button;
};

const getItemTexts = () => screen.getAllByRole('listitem').map(item => item.textContent);

it('gives the focus back to the button of an item whose node moved', () => {
  render(<List />);
  // Swapping the first two moves the node of the first one, after the second
  const button = clickWithFocus('Move abgate later');

  expect(getItemTexts()[1]).toContain('abgate');
  expect(document.activeElement).toBe(button);
});

it('keeps the focus on the earlier button of an item moved earlier', () => {
  render(<List />);
  const button = clickWithFocus('Move rkr-distortion earlier');

  expect(getItemTexts()[1]).toContain('rkr-distortion');
  expect(document.activeElement).toBe(button);
});

it('leaves the focus alone when it stayed on the button', () => {
  render(<List />);
  // Here React moves the node of the other item, so the focused one stays in place
  const button = screen.getByRole('button', { name: 'Move c-autofilter earlier' });
  const focus = vi.spyOn(button, 'focus');

  clickWithFocus('Move c-autofilter earlier');

  expect(getItemTexts()[0]).toContain('c-autofilter');
  expect(document.activeElement).toBe(button);
  expect(focus).toHaveBeenCalledTimes(1);
});

it('moves no focus on a render without a move', () => {
  const { rerender } = render(<List />);
  const outside = document.createElement('button');
  document.body.append(outside);
  outside.focus();

  rerender(<List />);

  expect(document.activeElement).toBe(outside);
  outside.remove();
});
