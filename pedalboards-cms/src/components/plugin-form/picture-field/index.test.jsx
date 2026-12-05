// Dependencies
import { fireEvent, screen } from '@testing-library/react';

// Utils
import { render } from '../../../test-utils';

// Components
import PictureField from '.';

const PEDAL = new File(['png'], 'pedal.png', { type: 'image/png' });

// The file input, which has no role of its own
const readInput = () => document.querySelector('.picture-field input[type="file"]');

describe('PictureField', () => {
  it('asks for the picture of a new plugin, which is required', () => {
    render(<PictureField id="plugin-picture" isNew />);

    expect(screen.getByRole('region', { name: 'Pedal picture' })).toBeTruthy();
    expect(document.querySelector('.text-field-star')).not.toBeNull();
    expect(screen.getByText('Add the pedal picture')).toBeTruthy();
    expect(screen.getByText('Required to create the plugin.')).toBeTruthy();
    expect(readInput().id).toBe('plugin-picture');
    const title = document.getElementById(readInput().getAttribute('aria-labelledby'));

    expect(title.firstChild.textContent).toBe('Pedal picture');
  });

  it('offers to replace the picture of an edited plugin', () => {
    render(<PictureField />);

    expect(screen.getByText('Replace the picture')).toBeTruthy();
    expect(screen.getByText('Leave it empty to keep the current picture.')).toBeTruthy();
    expect(document.querySelector('.text-field-star')).toBeNull();
  });

  it('shows the chosen file, sent with the save', () => {
    render(<PictureField picture={PEDAL} />);

    expect(screen.getByText('pedal.png')).toBeTruthy();
    expect(screen.getByText('Uploaded when you save.')).toBeTruthy();
  });

  it('describes the input with what it takes and with its hint', () => {
    render(<PictureField isNew />);

    const descriptionIds = readInput().getAttribute('aria-describedby').split(' ');

    expect(descriptionIds.map(id => document.getElementById(id).textContent)).toEqual([
      'PNG, JPEG, GIF or WebP, 5 MiB at most. Click or drop a file.',
      'Required to create the plugin.'
    ]);
  });

  it('gives a chosen file to its callback, then empties the input', () => {
    const onChange = vi.fn();
    render(<PictureField onChange={onChange} />);

    fireEvent.change(readInput(), { target: { files: [PEDAL] } });

    expect(onChange).toHaveBeenCalledExactlyOnceWith(PEDAL);
    expect(readInput().value).toBe('');
  });

  it('takes a dropped file, and marks the zone while a file hovers it', () => {
    const onChange = vi.fn();
    render(<PictureField onChange={onChange} />);
    const zone = document.querySelector('.picture-field-zone');

    fireEvent.dragOver(zone);

    expect(zone.dataset.dragging).toBe('true');

    fireEvent.dragLeave(zone);

    expect(zone.dataset.dragging).toBe('false');

    fireEvent.dragOver(zone);
    fireEvent.drop(zone, { dataTransfer: { files: [PEDAL] } });

    expect(onChange).toHaveBeenCalledExactlyOnceWith(PEDAL);
    expect(zone.dataset.dragging).toBe('false');
  });

  it('ignores a drop without a file', () => {
    const onChange = vi.fn();
    render(<PictureField onChange={onChange} />);

    fireEvent.drop(document.querySelector('.picture-field-zone'));

    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows its problem in place of its hint', () => {
    render(<PictureField isNew error="Add the pedal picture to create the plugin." />);

    expect(readInput().getAttribute('aria-invalid')).toBe('true');
    expect(screen.queryByText('Required to create the plugin.')).toBeNull();
    expect(screen.getByText('Add the pedal picture to create the plugin.').dataset.error)
      .toBe('true');
  });

  it('ignores a chosen file without a callback', () => {
    render(<PictureField onChange="change" />);

    expect(() => fireEvent.change(readInput(), { target: { files: [PEDAL] } })).not.toThrow();
  });

  it('renders the field of an edited plugin without props', () => {
    render(<PictureField error={404} />);

    expect(readInput().getAttribute('aria-invalid')).toBe('false');
  });
});
