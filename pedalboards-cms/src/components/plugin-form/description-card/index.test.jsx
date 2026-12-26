// Dependencies
import { fireEvent, screen } from '@testing-library/react';

// Utils
import { render } from '../../../test-utils';

// Components
import DescriptionCard from '.';

const VALUES = {
  description: 'A soft clip.', authorName: 'MDA', authorAvatarUrl: 'https://mda.example/me.png'
};

describe('DescriptionCard', () => {
  it('shows the description with its count, and the author', () => {
    render(<DescriptionCard values={VALUES} />);

    expect(screen.getByRole('group', { name: 'Description and author' })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Description' }).value).toBe('A soft clip.');
    expect(screen.getByText('12 characters')).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Author' }).value).toBe('MDA');
    expect(screen.getByRole('textbox', { name: 'Author avatar URL' }).getAttribute('type'))
      .toBe('url');
  });

  it.each([
    ['Description', 'description'],
    ['Author', 'authorName'],
    ['Author avatar URL', 'authorAvatarUrl']
  ])('shows the problem of the field %s, which describes it', (label, field) => {
    render(<DescriptionCard values={VALUES} errors={{ [field]: 'Too long.' }} />);

    const input = screen.getByRole('textbox', { name: label });
    const noteId = input.getAttribute('aria-describedby');

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(noteId).textContent).toBe('Too long.');
    expect(document.querySelectorAll('[aria-invalid="true"]')).toHaveLength(1);
  });

  it('keeps the count of the description under its problem', () => {
    render(<DescriptionCard values={VALUES} errors={{ description: 'Too long.' }} />);

    expect(screen.getByText('12 characters')).toBeTruthy();
  });

  it('gives each changed field to its callback', () => {
    const onFieldChange = vi.fn();
    render(<DescriptionCard values={VALUES} onFieldChange={onFieldChange} />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Author' }), { target: { value: 'MOD' } });

    expect(onFieldChange).toHaveBeenCalledExactlyOnceWith({ field: 'authorName', value: 'MOD' });
  });

  it('ignores typing without a callback', () => {
    render(<DescriptionCard values={VALUES} onFieldChange="change" />);

    expect(() => fireEvent.change(
      screen.getByRole('textbox', { name: 'Author' }),
      { target: { value: 'MOD' } }
    )).not.toThrow();
  });

  it('renders empty fields without props', () => {
    render(<DescriptionCard />);

    expect(screen.getByText('0 characters')).toBeTruthy();
  });
});
