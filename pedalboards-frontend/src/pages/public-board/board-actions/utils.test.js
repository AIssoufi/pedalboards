// Utils
import { getCopyBoardText } from './utils';

describe('getCopyBoardText', () => {
  it.each([
    [{ isCopying: false, isCopied: false }, 'Copy to my pedalboards'],
    [{ isCopying: true, isCopied: false }, 'Copying…'],
    [{ isCopying: true, isCopied: true }, 'Copying…'],
    [{ isCopying: false, isCopied: true }, 'Copied'],
    [{}, 'Copy to my pedalboards']
  ])('reads the state %j', (state, text) => {
    expect(getCopyBoardText(state)).toBe(text);
  });
});
