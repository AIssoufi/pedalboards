// Utils
import { toNameSaveErrorMessage } from '.';

// Constants
import { NAME_SAVE_MESSAGES } from './constants';

describe('toNameSaveErrorMessage', () => {
  it('tells that the API refused the name', () => {
    expect(toNameSaveErrorMessage({ status: 400 })).toBe(NAME_SAVE_MESSAGES.NAME_REFUSED);
  });

  it.each([
    ['a failed network', {}],
    ['a server error', { status: 500 }],
    ['an ended session', { status: 401 }],
    ['a status written as text', { status: '400' }],
    ['no error', undefined],
    ['a null error', null]
  ])('asks to try again after %s', (description, error) => {
    expect(toNameSaveErrorMessage(error)).toBe(NAME_SAVE_MESSAGES.SAVE_FAILED);
  });
});
