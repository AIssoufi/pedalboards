// Utils
import { readFirstFile, toPictureAction, toPictureHint } from './utils';

const PEDAL = new File(['png'], 'pedal.png', { type: 'image/png' });

describe('toPictureAction', () => {
  it.each([
    ['the name of the chosen file', { picture: PEDAL, isNew: true }, 'pedal.png'],
    ['to add one for a new plugin', { isNew: true }, 'Add the pedal picture'],
    ['to replace it for an edited plugin', { picture: null }, 'Replace the picture'],
    ['to add one for a file without a name', { picture: new File([], ''), isNew: true },
      'Add the pedal picture'],
    ['to replace it for a blob without a name', { picture: new Blob(['x']) }, 'Replace the picture']
  ])('tells %s', (label, params, expected) => {
    expect(toPictureAction(params)).toBe(expected);
  });

  it('tells to replace it without parameters', () => {
    expect(toPictureAction()).toBe('Replace the picture');
  });
});

describe('toPictureHint', () => {
  it.each([
    ['a chosen file', { picture: PEDAL }, 'Uploaded when you save.'],
    ['a new plugin', { isNew: true, picture: 'pedal.png' }, 'Required to create the plugin.'],
    ['an edited plugin', { isNew: false }, 'Leave it empty to keep the current picture.']
  ])('helps with %s', (label, params, expected) => {
    expect(toPictureHint(params)).toBe(expected);
  });

  it('helps with an edited plugin without parameters', () => {
    expect(toPictureHint()).toBe('Leave it empty to keep the current picture.');
  });
});

describe('readFirstFile', () => {
  it('reads the first file of a list', () => {
    expect(readFirstFile([PEDAL, new File(['b'], 'b.png')])).toBe(PEDAL);
  });

  it.each([[[]], [null], [undefined], ['pedal.png'], [{ length: 1, 0: 'pedal.png' }], [42]])(
    'reads no file from %p',
    files => {
      expect(readFirstFile(files)).toBeNull();
    }
  );
});
