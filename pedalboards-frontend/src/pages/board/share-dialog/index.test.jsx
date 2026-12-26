// Dependencies
import {
  act, fireEvent, render, screen
} from '@testing-library/react';

// Components
import ShareDialog from '.';

// Constants
import {
  COPIED_TEXT, COPY_STATES, COPY_STATUS_TEXTS, COPY_TEXT, SHARE_DESCRIPTION, SHARE_TITLE
} from './constants';

// Utils
import { applyStylesheets } from '../../../test-utils/stylesheet';

const LINK = 'https://pedalboards.issoufi.fr/board?name=Funky%20wah%20rig&chain=abgate,rkr-distortion~off';

/**
 * Gives the page a clipboard, which jsdom has not.
 *
 * @param {(text: string) => Promise<void>} writeText - Copy of the clipboard.
 */
const stubClipboard = (writeText) => {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
};

afterEach(() => {
  delete navigator.clipboard;
  vi.restoreAllMocks();
});

describe('ShareDialog', () => {
  it('shows the link in a field, and starts on the copy button', () => {
    render(<ShareDialog link={LINK} />);

    const dialog = screen.getByRole('dialog', { name: SHARE_TITLE });
    expect(document.getElementById(dialog.getAttribute('aria-describedby')).textContent).toBe(SHARE_DESCRIPTION);
    const field = screen.getByRole('textbox', { name: 'Link' });
    expect(field.value).toBe(LINK);
    expect(field.readOnly).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: COPY_TEXT }));
  });

  it('copies the link, then says so', async () => {
    const writeText = vi.fn().mockResolvedValue();
    stubClipboard(writeText);
    render(<ShareDialog link={LINK} />);

    await act(async () => fireEvent.click(screen.getByRole('button', { name: COPY_TEXT })));

    expect(writeText).toHaveBeenCalledWith(LINK);
    expect(screen.getByRole('button', { name: COPIED_TEXT })).toBeDefined();
    expect(screen.getByRole('status').textContent).toBe(COPY_STATUS_TEXTS[COPY_STATES.COPIED]);
  });

  it.each([
    ['refuses the copy', () => stubClipboard(vi.fn().mockRejectedValue(new Error('Denied')))],
    ['has no clipboard', () => {}]
  ])('selects the link to copy by hand when the browser %s', async (description, setUp) => {
    setUp();
    render(<ShareDialog link={LINK} />);
    const field = screen.getByRole('textbox', { name: 'Link' });
    const select = vi.spyOn(field, 'select');

    await act(async () => fireEvent.click(screen.getByRole('button', { name: COPY_TEXT })));

    expect(document.activeElement).toBe(field);
    expect(select).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: COPY_TEXT })).toBeDefined();
    expect(screen.getByRole('status').textContent).toBe(COPY_STATUS_TEXTS[COPY_STATES.FAILED]);
  });

  it('keeps its empty status in the page, out of the column, until it has a text', async () => {
    applyStylesheets('pages/board/share-dialog/style.scss');
    stubClipboard(vi.fn().mockResolvedValue());
    render(<ShareDialog link={LINK} />);
    // Found by its role, so never hidden from a screen reader
    const status = screen.getByRole('status');

    expect(status.childNodes).toHaveLength(0);
    expect(getComputedStyle(status).position).toBe('absolute');

    await act(async () => fireEvent.click(screen.getByRole('button', { name: COPY_TEXT })));

    expect(screen.getByRole('status')).toBe(status);
    expect(status.textContent).toBe(COPY_STATUS_TEXTS[COPY_STATES.COPIED]);
    expect(getComputedStyle(status).position).toBe('static');
  });

  it('selects the whole link when the field takes the focus', () => {
    render(<ShareDialog link={LINK} />);
    const field = screen.getByRole('textbox', { name: 'Link' });
    const select = vi.spyOn(field, 'select');

    fireEvent.focus(field);

    expect(select).toHaveBeenCalled();
  });

  it('closes with its close button', () => {
    const onClose = vi.fn();
    render(<ShareDialog link={LINK} onClose={onClose} />);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows an empty field without a link', () => {
    render(<ShareDialog />);

    expect(screen.getByRole('textbox', { name: 'Link' }).value).toBe('');
  });
});
