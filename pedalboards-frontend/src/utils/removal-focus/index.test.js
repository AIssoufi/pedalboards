// Utils
import { pickFocusAfterRemoval } from '.';

describe('pickFocusAfterRemoval', () => {
  const BUTTONS = ['first', 'second', 'third'];

  it('picks the button now at the place of the item removed', () => {
    expect(pickFocusAfterRemoval({ buttons: BUTTONS, index: 1, fallback: 'heading' })).toBe('second');
  });

  it('picks the last button once the last item is removed', () => {
    expect(pickFocusAfterRemoval({ buttons: BUTTONS, index: 3, fallback: 'heading' })).toBe('third');
  });

  it.each([
    ['no button is left', { buttons: [], index: 0, fallback: 'heading' }],
    ['the buttons are missing', { index: 2, fallback: 'heading' }]
  ])('picks the fallback when %s', (_case, params) => {
    expect(pickFocusAfterRemoval(params)).toBe('heading');
  });

  it('picks nothing without a button nor a fallback', () => {
    expect(pickFocusAfterRemoval({ index: 0 })).toBeNull();
  });
});
