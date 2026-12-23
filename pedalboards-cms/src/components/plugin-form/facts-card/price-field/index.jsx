// Dependencies
import { useId } from 'react';

// Components
import ChoiceGroup from '../choice-group';

// Constants
import { PRICE_CHOICES, PRICE_TITLE } from './constants';
import { UNKNOWN_PRICE } from '../../../../utils/plugin-facts/constants';

// Style
import './style.scss';

/**
 * @typedef {object} PriceFieldProps
 * @property {string} [price=''] - Id of the chosen price, empty when it is not known.
 * @property {(price: string) => void} [onChange] - Called with the id of the price chosen.
 */

/**
 * Choice of the price of a plugin: unknown, free or paid, never an amount.
 *
 * @param {PriceFieldProps} props
 * @returns {import('react').ReactElement} The group of radios.
 */
const PriceField = ({ price = UNKNOWN_PRICE, onChange }) => {
  const groupId = useId();
  const choose = chosenPrice => {
    if (typeof onChange === 'function') onChange(chosenPrice);
  };

  return (
    <ChoiceGroup title={PRICE_TITLE}>
      <div className="price-field-choices">
        {PRICE_CHOICES.map(([id, text]) => (
          <label key={id} className="price-field-choice">
            <input
              type="radio"
              name={groupId}
              value={id}
              checked={id === price}
              onChange={() => choose(id)}
            />
            {text}
          </label>
        ))}
      </div>
    </ChoiceGroup>
  );
};

export default PriceField;
