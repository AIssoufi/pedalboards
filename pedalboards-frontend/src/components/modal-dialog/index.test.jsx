// Dependencies
import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import ModalDialog from '.';

const TITLE = 'Share this pedalboard';
const DESCRIPTION = 'Anyone with the link sees the chain.';

/**
 * A page with a button that opens the dialog, which its close button and Escape close.
 *
 * @param {Object} props
 * @param {import('react').ReactNode} [props.children] - Content of the dialog.
 */
const Page = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>Share</button>
      {isOpen && (
        <ModalDialog title={TITLE} description={DESCRIPTION} onClose={() => setIsOpen(false)}>
          {children}
        </ModalDialog>
      )}
    </>
  );
};

const openDialog = () => {
  const opener = screen.getByRole('button', { name: 'Share' });
  opener.focus();
  fireEvent.click(opener);
  return opener;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ModalDialog', () => {
  it('is named by its title and described by its description', () => {
    render(<ModalDialog title={TITLE} description={DESCRIPTION} />);

    const dialog = screen.getByRole('dialog', { name: TITLE });
    expect(document.getElementById(dialog.getAttribute('aria-describedby')).textContent).toBe(DESCRIPTION);
    expect(screen.getByRole('heading', { level: 2, name: TITLE })).toBeDefined();
  });

  it.each([[''], ['  '], [undefined]])('has no description for %j', (description) => {
    render(<ModalDialog title={TITLE} description={description} />);

    expect(screen.getByRole('dialog').hasAttribute('aria-describedby')).toBe(false);
  });

  it('shows its content, and adds the class it is given', () => {
    render(<ModalDialog title={TITLE} className="export-dialog"><p>The chain</p></ModalDialog>);

    expect(screen.getByText('The chain')).toBeDefined();
    expect(screen.getByRole('dialog').className).toBe('modal-dialog export-dialog');
  });

  it('asks to confirm as an alert dialog, without a close button', () => {
    render(<ModalDialog title="Delete Rig?" description="This cannot be undone." isAlert><button type="button">Keep it</button></ModalDialog>);

    const dialog = screen.getByRole('alertdialog', { name: 'Delete Rig?' });
    expect(document.getElementById(dialog.getAttribute('aria-describedby')).textContent).toBe('This cannot be undone.');
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('cancels an alert dialog on Escape', () => {
    const onClose = vi.fn();
    render(<ModalDialog title="Delete Rig?" isAlert onClose={onClose}><button type="button">Keep it</button></ModalDialog>);

    fireEvent.keyDown(screen.getByRole('button', { name: 'Keep it' }), { key: 'Escape' });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('moves the focus to its close button when it opens', () => {
    render(<Page />);

    openDialog();

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
  });

  it('moves the focus to the element marked to take it', () => {
    render(<Page><button type="button" data-autofocus="true">Copy</button></Page>);

    openDialog();

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Copy' }));
  });

  it('closes with its close button and gives the focus back', () => {
    render(<Page />);
    const opener = openDialog();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('closes on Escape, from any of its elements, and gives the focus back', () => {
    render(<Page><button type="button">Copy</button></Page>);
    const opener = openDialog();

    fireEvent.keyDown(screen.getByRole('button', { name: 'Copy' }), { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('stays open on another key', () => {
    render(<Page />);
    openDialog();

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Enter' });

    expect(screen.getByRole('dialog')).toBeDefined();
  });

  it('closes when the browser asks to, without letting it close the dialog itself', () => {
    render(<Page />);
    openDialog();
    const cancel = new Event('cancel', { cancelable: true });

    fireEvent(screen.getByRole('dialog'), cancel);

    expect(cancel.defaultPrevented).toBe(true);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('calls the latest close handler it is given', () => {
    const first = vi.fn();
    const latest = vi.fn();
    const { rerender } = render(<ModalDialog title={TITLE} onClose={first} />);
    rerender(<ModalDialog title={TITLE} onClose={latest} />);

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledTimes(1);
  });

  it('does nothing on a close without a handler', () => {
    render(<ModalDialog title={TITLE} />);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(screen.getByRole('dialog')).toBeDefined();
  });

  it('opens as a modal and closes in a browser that has modal dialogs', () => {
    const showModal = vi.fn(function open() {
      this.setAttribute('open', '');
    });
    const close = vi.fn(function shut() {
      this.removeAttribute('open');
    });
    window.HTMLDialogElement.prototype.showModal = showModal;
    window.HTMLDialogElement.prototype.close = close;

    try {
      const { unmount } = render(<ModalDialog title={TITLE} />);
      expect(showModal).toHaveBeenCalledTimes(1);

      unmount();
      expect(close).toHaveBeenCalledTimes(1);
    } finally {
      delete window.HTMLDialogElement.prototype.showModal;
      delete window.HTMLDialogElement.prototype.close;
    }
  });

  it('draws an icon before the title, hidden from screen readers, and none without its path', () => {
    const { rerender } = render(<ModalDialog title={TITLE} iconPath="M12 3 2 20h20L12 3z" />);

    const heading = screen.getByRole('heading', { name: TITLE });
    expect(heading.querySelector('.modal-dialog-icon').getAttribute('aria-hidden')).toBe('true');
    expect(heading.className).toContain('modal-dialog-title-with-icon');

    rerender(<ModalDialog title={TITLE} iconPath="  " />);

    expect(screen.getByRole('heading', { name: TITLE }).querySelector('svg')).toBeNull();
  });
});
