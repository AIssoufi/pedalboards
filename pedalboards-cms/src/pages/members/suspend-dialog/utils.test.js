import { toSuspendTitle } from './utils';

describe('toSuspendTitle', () => {
  it('asks to suspend the member by their name', () => {
    expect(toSuspendTitle('Léa Martin')).toBe('Suspend Léa Martin?');
  });

  it('trims the name', () => {
    expect(toSuspendTitle('  Léa  ')).toBe('Suspend Léa?');
  });

  it.each([['an empty name', ''], ['a blank name', '  '], ['no name', undefined], ['a name that is not a text', 42]])(
    'names "this member" for %s',
    (label, name) => {
      expect(toSuspendTitle(name)).toBe('Suspend this member?');
    }
  );
});
