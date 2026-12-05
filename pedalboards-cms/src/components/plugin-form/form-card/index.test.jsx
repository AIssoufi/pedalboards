// Dependencies
import { screen } from '@testing-library/react';

// Utils
import { render } from '../../../test-utils';

// Components
import FormCard from '.';

describe('FormCard', () => {
  it('groups its fields under its title, with what they are for', () => {
    render(
      <FormCard title="Identity" description="How the plugin is named.">
        <input aria-label="Name" />
      </FormCard>
    );

    const group = screen.getByRole('group', { name: 'Identity' });

    expect(group.textContent).toContain('How the plugin is named.');
    expect(group.querySelector('input')).not.toBeNull();
  });

  it('leaves out an empty description', () => {
    const { container } = render(<FormCard title="Controls" />);

    expect(container.querySelector('.form-card-description')).toBeNull();
  });

  it('renders an empty card without props', () => {
    const { container } = render(<FormCard />);

    expect(container.querySelector('fieldset')).not.toBeNull();
  });
});
