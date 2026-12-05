// Utils
import {
  closeDialog, findInitialFocus, openDialog, restoreFocus
} from './utils';

const createDialog = (html = '') => {
  const dialog = document.createElement('dialog');
  dialog.innerHTML = html;
  document.body.append(dialog);
  return dialog;
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('openDialog and closeDialog', () => {
  it('show and hide a dialog in a browser without modal dialogs', () => {
    const dialog = createDialog();

    openDialog(dialog);
    expect(dialog.open).toBe(true);

    closeDialog(dialog);
    expect(dialog.open).toBe(false);
  });

  it('use the modal methods of the browser when it has them', () => {
    const dialog = createDialog();
    dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''));
    dialog.close = vi.fn(() => dialog.removeAttribute('open'));

    openDialog(dialog);
    closeDialog(dialog);

    expect(dialog.showModal).toHaveBeenCalledTimes(1);
    expect(dialog.close).toHaveBeenCalledTimes(1);
  });

  it('open an open dialog and close a closed one without a call', () => {
    const dialog = createDialog();
    dialog.showModal = vi.fn();
    dialog.close = vi.fn();

    closeDialog(dialog);
    dialog.setAttribute('open', '');
    openDialog(dialog);

    expect(dialog.showModal).not.toHaveBeenCalled();
    expect(dialog.close).not.toHaveBeenCalled();
  });
});

describe('findInitialFocus', () => {
  it('finds the element marked to take the focus', () => {
    const dialog = createDialog('<button>Close</button><input data-autofocus="true" />');

    expect(findInitialFocus(dialog).tagName).toBe('INPUT');
  });

  it('finds the first button without a marked element', () => {
    const dialog = createDialog('<p>Text</p><button>Close</button><button>Copy</button>');

    expect(findInitialFocus(dialog).textContent).toBe('Close');
  });

  it('finds nothing in a dialog without a button', () => {
    expect(findInitialFocus(createDialog('<p>Text</p>'))).toBeNull();
  });
});

describe('restoreFocus', () => {
  it('focuses the element that had the focus', () => {
    const opener = document.createElement('button');
    document.body.append(opener);

    restoreFocus(opener);

    expect(document.activeElement).toBe(opener);
  });

  it.each([
    ['an element that left the page', document.createElement('button')],
    ['null', null],
    ['a value that is not an element', 'button']
  ])('does nothing for %s', (_case, opener) => {
    expect(() => restoreFocus(opener)).not.toThrow();
    expect(document.activeElement).toBe(document.body);
  });
});
