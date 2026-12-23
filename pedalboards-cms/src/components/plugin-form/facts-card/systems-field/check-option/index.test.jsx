// Dependencies
import { fireEvent, screen } from '@testing-library/react';

// Utils
import { render } from '../../../../../test-utils';

// Components
import CheckOption from '.';

describe('CheckOption', () => {
  it('names its checkbox, and tells when it is toggled', () => {
    const onToggle = vi.fn();
    render(<CheckOption label="Linux" isChecked onToggle={onToggle} />);

    const checkbox = screen.getByRole('checkbox', { name: 'Linux' });

    expect(checkbox.checked).toBe(true);

    fireEvent.click(checkbox);

    expect(onToggle).toHaveBeenCalledExactlyOnceWith();
  });

  it('is unchecked without props, and ignores a click', () => {
    render(<CheckOption />);

    const checkbox = screen.getByRole('checkbox');

    expect(checkbox.checked).toBe(false);
    expect(() => fireEvent.click(checkbox)).not.toThrow();
  });
});
