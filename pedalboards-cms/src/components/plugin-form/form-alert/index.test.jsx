// Dependencies
import { screen } from '@testing-library/react';

// Utils
import { render } from '../../../test-utils';

// Components
import FormAlert from '.';

describe('FormAlert', () => {
  it('tells screen readers at once why the form cannot be saved', () => {
    render(<FormAlert title="This plugin already exists">Change the name.</FormAlert>);

    const alert = screen.getByRole('alert');

    expect(alert.querySelector('.form-alert-title').textContent).toBe('This plugin already exists');
    expect(alert.querySelector('.form-alert-text').textContent).toBe('Change the name.');
  });

  it('shows the text alone without a title', () => {
    render(<FormAlert>2 fields need a fix before saving.</FormAlert>);

    expect(document.querySelector('.form-alert-title')).toBeNull();
  });

  it('renders an empty alert without props', () => {
    render(<FormAlert />);

    expect(screen.getByRole('alert').textContent).toBe('');
  });
});
