// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import BoardHead from '.';

// Constants
import { MAX_BOARD_NAME_LENGTH } from '../../../redux/board/constants';
import {
  COPY_TO_MINE_TEXT, EXPORT_TEXT, NAME_LABEL, SAVE_TEXT, SAVED_TEXT, SAVING_TEXT, SHARE_TEXT, SHARED_EYEBROW, SHARED_NOTICE
} from './constants';

const SUMMARY = '4 pedals in the chain, 1 bypassed';

/**
 * Renders the head with spies for its handlers.
 *
 * @param {Object} [props] - Props of the head.
 * @returns {Object} The spies, by handler.
 */
const renderHead = (props = {}) => {
  const handlers = {
    onRename: vi.fn(), onExport: vi.fn(), onShare: vi.fn(), onSave: vi.fn(), onCopy: vi.fn()
  };
  render(<BoardHead name="Funky wah rig" summary={SUMMARY} {...handlers} {...props} />);
  return handlers;
};

const getButtonTexts = () => screen.getAllByRole('button').map(button => button.textContent);

describe('BoardHead', () => {
  it('names the board in a field that renames it, and counts its pedals', () => {
    const { onRename } = renderHead();

    const field = screen.getByRole('textbox', { name: NAME_LABEL });
    expect(field.value).toBe('Funky wah rig');
    expect(field.getAttribute('maxlength')).toBe(String(MAX_BOARD_NAME_LENGTH));
    expect(field.getAttribute('placeholder')).toBe('My pedalboard');
    expect(screen.getByText(SUMMARY)).toBeDefined();

    fireEvent.change(field, { target: { value: 'Ambient pad' } });

    expect(onRename).toHaveBeenCalledWith('Ambient pad');
  });

  it('exports, shares and saves the board', () => {
    const { onExport, onShare, onSave } = renderHead();

    expect(getButtonTexts()).toEqual([EXPORT_TEXT, SHARE_TEXT, SAVE_TEXT]);

    fireEvent.click(screen.getByRole('button', { name: EXPORT_TEXT }));
    fireEvent.click(screen.getByRole('button', { name: SHARE_TEXT }));
    fireEvent.click(screen.getByRole('button', { name: SAVE_TEXT }));

    expect(onExport).toHaveBeenCalledTimes(1);
    expect(onShare).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('keeps the export for later on demand, with the same text and the other buttons on', () => {
    const { onExport } = renderHead({ isExportDisabled: true });

    const button = screen.getByRole('button', { name: EXPORT_TEXT });
    expect(button.disabled).toBe(true);
    fireEvent.click(button);

    expect(onExport).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: SHARE_TEXT }).disabled).toBe(false);
    expect(screen.getByRole('button', { name: SAVE_TEXT }).disabled).toBe(false);
  });

  it('echoes a save on its button', () => {
    renderHead({ isSaved: true });

    expect(screen.getByRole('button', { name: SAVED_TEXT })).toBeDefined();
  });

  it('tells a running save, and does nothing until it ends', () => {
    const { onSave } = renderHead({ isSaving: true, isSaved: true });

    const button = screen.getByRole('button', { name: SAVING_TEXT });
    fireEvent.click(button);

    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('leaves the save button enabled otherwise', () => {
    renderHead();

    expect(screen.getByRole('button', { name: SAVE_TEXT }).hasAttribute('aria-disabled')).toBe(false);
  });

  it('shows a shared board as text, with the button that copies it', () => {
    const { onCopy } = renderHead({ isShared: true, ownPedalCount: 2 });

    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText(SHARED_EYEBROW)).toBeDefined();
    expect(screen.getByText('Funky wah rig')).toBeDefined();
    expect(screen.getByText(`${SHARED_NOTICE} Copying it replaces your pedalboard of 2 pedals.`)).toBeDefined();
    expect(getButtonTexts()).toEqual([EXPORT_TEXT, SHARE_TEXT, COPY_TO_MINE_TEXT]);

    fireEvent.click(screen.getByRole('button', { name: COPY_TO_MINE_TEXT }));

    expect(onCopy).toHaveBeenCalledTimes(1);
  });

  it('names a nameless shared board by the default name', () => {
    renderHead({ isShared: true, name: '  ' });

    expect(screen.getByText('My pedalboard')).toBeDefined();
  });

  it('renders and clicks without props', () => {
    render(<BoardHead />);

    expect(screen.getByRole('textbox', { name: NAME_LABEL }).value).toBe('');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Rig' } });
    screen.getAllByRole('button').forEach(button => fireEvent.click(button));

    expect(getButtonTexts()).toEqual([EXPORT_TEXT, SHARE_TEXT, SAVE_TEXT]);
  });
});
