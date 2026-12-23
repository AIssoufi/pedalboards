// Dependencies
import { fireEvent, screen } from '@testing-library/react';

// Utils
import { render } from '../../../../test-utils';

// Components
import PriceField from '.';

const readChecked = () => screen.getAllByRole('radio')
  .filter(radio => radio.checked)
  .map(radio => radio.labels[0].textContent);

describe('PriceField', () => {
  it('offers the three prices, and checks the chosen one', () => {
    render(<PriceField price="paid" />);

    expect(screen.getByRole('group', { name: 'Price' })).toBeTruthy();
    expect(screen.getAllByRole('radio').map(radio => radio.labels[0].textContent))
      .toEqual(['Unknown', 'Free', 'Paid']);
    expect(readChecked()).toEqual(['Paid']);
  });

  it('checks the unknown price without props', () => {
    render(<PriceField />);

    expect(readChecked()).toEqual(['Unknown']);
  });

  it.each([['Free', '', 'free'], ['Unknown', 'free', '']])(
    'gives the price "%s" to its callback',
    (name, price, expected) => {
      const onChange = vi.fn();
      render(<PriceField price={price} onChange={onChange} />);

      fireEvent.click(screen.getByRole('radio', { name }));

      expect(onChange).toHaveBeenCalledExactlyOnceWith(expected);
    }
  );

  it('ignores a choice without a callback', () => {
    render(<PriceField onChange="change" />);

    expect(() => fireEvent.click(screen.getByRole('radio', { name: 'Free' }))).not.toThrow();
  });
});
