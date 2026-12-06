// Dependencies
import { fireEvent, screen } from '@testing-library/react';

// Utils
import { render } from '../../test-utils';

// Components
import SearchField from '.';

const LABEL = 'Search the plugins';
const PLACEHOLDER = 'Search by name, brand or id';

const readField = () => screen.getByRole('searchbox', { name: LABEL });

describe('SearchField', () => {
  it('shows the searched text and the fields that the search reads', () => {
    render(<SearchField label={LABEL} placeholder={PLACEHOLDER} value="gate" />);

    expect(readField().value).toBe('gate');
    expect(readField().getAttribute('placeholder')).toBe('Search by name, brand or id');
  });

  it('gives each typed text, its spaces kept, to the search callback', () => {
    const onSearch = vi.fn();
    render(<SearchField label={LABEL} placeholder={PLACEHOLDER} value="gate" onSearch={onSearch} />);

    fireEvent.change(readField(), { target: { value: 'gate ' } });

    expect(onSearch).toHaveBeenCalledExactlyOnceWith('gate ');
  });

  it('gives an empty text when the field is cleared', () => {
    const onSearch = vi.fn();
    render(<SearchField label={LABEL} placeholder={PLACEHOLDER} value="gate" onSearch={onSearch} />);

    fireEvent.change(readField(), { target: { value: '' } });

    expect(onSearch).toHaveBeenCalledExactlyOnceWith('');
  });

  it.each([undefined, 'search'])('ignores typing with the callback %p', onSearch => {
    render(<SearchField label={LABEL} placeholder={PLACEHOLDER} onSearch={onSearch} />);

    expect(() => fireEvent.change(readField(), { target: { value: 'gate' } })).not.toThrow();
  });

  it.each([42, null])('shows an empty field for the value %p', value => {
    render(<SearchField label={LABEL} placeholder={PLACEHOLDER} value={value} />);

    expect(readField().value).toBe('');
  });

  it('renders an empty field without props', () => {
    render(<SearchField label={LABEL} placeholder={PLACEHOLDER} />);

    expect(readField().value).toBe('');
  });
});
