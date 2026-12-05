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
