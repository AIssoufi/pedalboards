// Constants
import {
  ADD_TO_BOARD_TEXT, ADD_TO_MY_BOARD_TEXT, BOARD_BUTTON_VARIANTS, ON_BOARD_TEXT
} from './constants';

// Utils
import { buildBoardButtonName, pickBoardButtonText } from './utils';

describe('pickBoardButtonText', () => {
  it.each([
    [BOARD_BUTTON_VARIANTS.COMPACT, false, ADD_TO_BOARD_TEXT],
    [BOARD_BUTTON_VARIANTS.SECONDARY, false, ADD_TO_MY_BOARD_TEXT],
    [BOARD_BUTTON_VARIANTS.COMPACT, true, ON_BOARD_TEXT],
    [BOARD_BUTTON_VARIANTS.SECONDARY, true, ON_BOARD_TEXT]
  ])('reads, for the %s button with the plugin on the board: %j, "%s"', (variant, isOnBoard, text) => {
    expect(pickBoardButtonText({ isOnBoard, variant })).toBe(text);
  });

  it.each([['unknown'], [undefined]])('takes the variant %j as the compact one', (variant) => {
    expect(pickBoardButtonText({ isOnBoard: false, variant })).toBe(ADD_TO_BOARD_TEXT);
  });

  it.each([[1], ['true'], [undefined], [null]])('takes %j as a plugin off the board', (isOnBoard) => {
    expect(pickBoardButtonText({ isOnBoard, variant: BOARD_BUTTON_VARIANTS.COMPACT })).toBe(ADD_TO_BOARD_TEXT);
  });
});

describe('buildBoardButtonName', () => {
  it('starts with the text, then names the plugin', () => {
    expect(buildBoardButtonName({ text: ADD_TO_BOARD_TEXT, title: ' AutoFilter ' })).toBe('Add to board, AutoFilter');
  });

  it.each([[''], ['   '], [undefined], [null], [42]])('leaves the text to name the button for the title %j', (title) => {
    expect(buildBoardButtonName({ text: ON_BOARD_TEXT, title })).toBeUndefined();
  });
});
