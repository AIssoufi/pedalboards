// Components
import FormCard from '../form-card';
import PriceField from './price-field';
import SystemsField from './systems-field';
import TextField from '../text-field';

// Constants
import { FIELD_IDS } from '../constants';
import { FACT_FIELDS, FACTS_CARD } from './constants';

// Style
import './style.scss';

/**
 * @typedef {object} FactsCardProps
 * @property {Partial<import('../utils').PluginFormValues>} [values={}] - Values of the form.
 * @property {Partial<import('../utils').PluginFormErrors>} [errors={}] - Problems to show.
 * @property {(params: { field: string, value: string }) => void} [onFieldChange] - Called with a
 *   changed text or price.
 * @property {(system: string) => void} [onSystemToggle] - Called with the id of a system checked
 *   or unchecked.
 * @property {(params: { system: string, format: string }) => void} [onFormatToggle] - Called with
 *   a format of a system checked or unchecked.
 */

/**
 * Card of the published facts of a plugin, all optional: its official page, the systems it runs
 * on with their formats, its price, its licence and the name of its download. The form of the
 * owner and the one of a proposal show it. A refused address is announced to screen readers.
 *
 * @param {FactsCardProps} props
 * @returns {import('react').ReactElement} The card.
 */
const FactsCard = ({
  values = {}, errors = {}, onFieldChange, onSystemToggle, onFormatToggle
}) => {
  const changeField = ({ field, value }) => {
    if (typeof onFieldChange === 'function') onFieldChange({ field, value });
  };

  // Gives the props of the text field of a fact
  const fieldProps = field => ({
    id: FIELD_IDS[field],
    value: values[field],
    onChange: value => changeField({ field, value }),
    ...FACT_FIELDS[field]
  });

  return (
    <FormCard title={FACTS_CARD.title} description={FACTS_CARD.description}>
      <TextField
        {...fieldProps('officialUrl')}
        type="url"
        isMono
        error={errors.officialUrl}
        isErrorAnnounced
      />
      <SystemsField
        choices={values.systems}
        onSystemToggle={onSystemToggle}
        onFormatToggle={onFormatToggle}
      />
      <PriceField
        price={values.price}
        onChange={value => changeField({ field: 'price', value })}
      />
      <div className="facts-card-texts">
        <TextField {...fieldProps('licence')} />
        <TextField {...fieldProps('package')} />
      </div>
    </FormCard>
  );
};

export default FactsCard;
