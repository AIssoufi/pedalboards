// Dependencies
import { screen } from '@testing-library/react';

// Utils
import { render } from '../../../../test-utils';

// Components
import ChoiceGroup from '.';

describe('ChoiceGroup', () => {
  it('names the group with its title and describes it with its hint', () => {
    render(<ChoiceGroup title="Price" hint="Never an amount."><input type="radio" /></ChoiceGroup>);

    const group = screen.getByRole('group', { name: 'Price' });

    expect(group.contains(screen.getByRole('radio'))).toBe(true);
    expect(screen.getByText('Never an amount.').id).toBe(group.getAttribute('aria-describedby'));
  });

  it('renders without a hint or a choice', () => {
    render(<ChoiceGroup />);

    expect(screen.getByRole('group').hasAttribute('aria-describedby')).toBe(false);
    expect(document.querySelector('.choice-group-hint')).toBeNull();
  });
});
