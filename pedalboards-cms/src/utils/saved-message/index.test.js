// Utils
import { readSavedMessage, toSavedMessageState } from '.';

describe('readSavedMessage', () => {
  it('reads the message that the navigation carried', () => {
    expect(readSavedMessage({ savedMessage: 'Gate created' })).toBe('Gate created');
  });

  it.each([null, undefined, 'Gate created', {}, { savedMessage: 42 }])(
    'reads no message from %p',
    state => {
      expect(readSavedMessage(state)).toBe('');
    }
  );
});

describe('toSavedMessageState', () => {
  it('carries the message', () => {
    expect(toSavedMessageState('Gate deleted')).toEqual({ savedMessage: 'Gate deleted' });
  });

  it.each([undefined, null, 42])('carries an empty text for %p', message => {
    expect(toSavedMessageState(message)).toEqual({ savedMessage: '' });
  });

  it('gives a state that reads back as its message', () => {
    expect(readSavedMessage(toSavedMessageState('Gate created'))).toBe('Gate created');
  });
});
