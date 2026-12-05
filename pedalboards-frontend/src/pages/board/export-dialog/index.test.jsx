// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import ExportDialog from '.';

// Constants
import {
  CANCEL_TEXT, CODE_LABEL, DOWNLOAD_ERROR_TEXT, DOWNLOAD_TEXT, EXPORT_TITLE, JSON_MEDIA_TYPE
} from './constants';

// Utils
import * as exportUtils from './utils';

const JSON_TEXT = '{\n  "name": "Funky wah rig"\n}';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ExportDialog', () => {
  it('shows the JSON in a region that the keyboard reaches, and starts on the download button', () => {
    render(<ExportDialog json={JSON_TEXT} fileName="funky-wah-rig.json" />);

    expect(screen.getByRole('dialog', { name: EXPORT_TITLE })).toBeDefined();
    const code = screen.getByRole('region', { name: CODE_LABEL });
    expect(code.textContent).toBe(JSON_TEXT);
    expect(code.getAttribute('tabindex')).toBe('0');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: DOWNLOAD_TEXT }));
  });

  it('downloads the file, then names it', () => {
    const download = vi.spyOn(exportUtils, 'downloadTextFile').mockReturnValue(true);
    render(<ExportDialog json={JSON_TEXT} fileName="funky-wah-rig.json" />);

    fireEvent.click(screen.getByRole('button', { name: DOWNLOAD_TEXT }));

    expect(download).toHaveBeenCalledWith({ text: JSON_TEXT, fileName: 'funky-wah-rig.json' });
    expect(screen.getByRole('button', { name: 'Saved as funky-wah-rig.json' })).toBeDefined();
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('says when the download could not start', () => {
    vi.spyOn(exportUtils, 'downloadTextFile').mockReturnValue(false);
    render(<ExportDialog json={JSON_TEXT} fileName="funky-wah-rig.json" />);

    fireEvent.click(screen.getByRole('button', { name: DOWNLOAD_TEXT }));

    expect(screen.getByRole('status').textContent).toBe(DOWNLOAD_ERROR_TEXT);
    expect(screen.getByRole('button', { name: DOWNLOAD_TEXT })).toBeDefined();
  });

  it.each([
    ['its cancel button', CANCEL_TEXT],
    ['its close button', 'Close']
  ])('closes with %s', (description, name) => {
    const onClose = vi.fn();
    render(<ExportDialog json={JSON_TEXT} onClose={onClose} />);

    fireEvent.click(screen.getByRole('button', { name }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('cancels without a handler', () => {
    render(<ExportDialog />);

    fireEvent.click(screen.getByRole('button', { name: CANCEL_TEXT }));

    expect(screen.getByRole('region', { name: CODE_LABEL }).textContent).toBe('');
  });

  it('downloads as JSON by default', () => {
    expect(JSON_MEDIA_TYPE).toBe('application/json');
  });
});
