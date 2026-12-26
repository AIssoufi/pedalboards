// Components
import CategoryField from './category-field';
import FormCard from '../form-card';
import TextField from '../text-field';

// Constants
import { FIELD_IDS } from '../constants';
import { ID_TEXTS, IDENTITY_CARD, IDENTITY_FIELDS } from './constants';

// Utils
import { toPluginId } from '../utils';

// Style
import './style.scss';

/**
 * @typedef {object} IdentityCardProps
 * @property {Partial<import('../utils').PluginFormValues>} [values={}] - Values of the form.
 * @property {Partial<import('../utils').PluginFormErrors>} [errors={}] - Problems to show.
 * @property {string} [pluginId=''] - Id of the edited plugin; empty for a new plugin, whose id
 *   comes from its name.
 * @property {(params: { field: string, value: string }) => void} [onFieldChange] - Called with a
 *   changed field.
 * @property {(text: string) => void} [onAddCategories] - Called with typed categories.
 * @property {(category: string) => void} [onRemoveCategory] - Called with a removed category.
 */

/**
 * Identity card of the plugin form: the name, the label, the brand and the version, the id that
 * the name gives, the LV2 identifier and the categories.
 *
 * @param {IdentityCardProps} props
 * @returns {import('react').ReactElement} The card.
 */
const IdentityCard = ({
  values = {}, errors = {}, pluginId = '', onFieldChange, onAddCategories, onRemoveCategory
}) => {
  const isNew = pluginId === '';
  const shownId = isNew ? toPluginId(values.name) || ID_TEXTS.pending : pluginId;

  // Gives the props of the text field of a value of the form
  const fieldProps = field => ({
    id: FIELD_IDS[field],
    value: values[field],
    error: errors[field],
    onChange: value => {
      if (typeof onFieldChange === 'function') onFieldChange({ field, value });
    },
    ...IDENTITY_FIELDS[field]
  });

  return (
    <FormCard title={IDENTITY_CARD.title} description={IDENTITY_CARD.description}>
      <div className="identity-card-pairs">
        <TextField {...fieldProps('name')} isRequired />
        <TextField {...fieldProps('label')} />
        <TextField {...fieldProps('brand')} isRequired />
        <TextField {...fieldProps('version')} isMono />
      </div>
      <p className="identity-card-id">
        <span>{ID_TEXTS.name}</span>
        <code>{shownId}</code>
        <span>{isNew ? ID_TEXTS.newHint : ID_TEXTS.editHint}</span>
      </p>
      <TextField {...fieldProps('uri')} isMono />
      <CategoryField
        id={FIELD_IDS.categories}
        label={IDENTITY_FIELDS.categories.label}
        hint={IDENTITY_FIELDS.categories.hint}
        error={errors.categories}
        categories={values.categories}
        onAdd={onAddCategories}
        onRemove={onRemoveCategory}
      />
    </FormCard>
  );
};

export default IdentityCard;
