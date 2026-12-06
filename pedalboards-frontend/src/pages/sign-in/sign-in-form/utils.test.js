// Utils
import { splitContactAddress } from './utils';

describe('splitContactAddress', () => {
  it('cuts a message around the contact address', () => {
    expect(splitContactAddress('Write to contact@issoufi.fr, today.')).toEqual([
      { text: 'Write to ', isContactAddress: false, start: 0 },
      { text: 'contact@issoufi.fr', isContactAddress: true, start: 9 },
      { text: ', today.', isContactAddress: false, start: 27 }
    ]);
  });

  it('keeps a message without the address whole', () => {
    expect(splitContactAddress('The sign-in did not go through.')).toEqual([
      { text: 'The sign-in did not go through.', isContactAddress: false, start: 0 }
    ]);
  });

  it('finds the address at both ends and twice, without empty parts', () => {
    expect(splitContactAddress('contact@issoufi.fr or contact@issoufi.fr')).toEqual([
      { text: 'contact@issoufi.fr', isContactAddress: true, start: 0 },
      { text: ' or ', isContactAddress: false, start: 18 },
      { text: 'contact@issoufi.fr', isContactAddress: true, start: 22 }
    ]);
  });

  it('leaves another address as text', () => {
    expect(splitContactAddress('Write to lea@example.com.')).toEqual([
      { text: 'Write to lea@example.com.', isContactAddress: false, start: 0 }
    ]);
  });

  it.each([['an empty message', ''], ['no message', null], ['a missing message', undefined], ['a number', 42]])(
    'gives no part for %s',
    (_, message) => {
      expect(splitContactAddress(message)).toEqual([]);
    }
  );
});
