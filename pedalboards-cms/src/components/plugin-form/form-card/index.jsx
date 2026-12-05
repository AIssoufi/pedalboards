// Style
import './style.scss';

/**
 * @typedef {object} FormCardProps
 * @property {string} [title=''] - Title of the card, such as "Identity".
 * @property {string} [description=''] - What the fields of the card are for.
 * @property {import('react').ReactNode} [children] - Fields of the card.
 */

/**
 * Card of the plugin form, which groups fields under a title, as a fieldset.
 *
 * @param {FormCardProps} props - The title, the description and the fields.
 * @returns {import('react').ReactElement} The card.
 */
const FormCard = ({ title = '', description = '', children = null }) => (
  <fieldset className="form-card">
    <legend className="form-card-title">{title}</legend>
    {description && <p className="form-card-description">{description}</p>}
    <div className="form-card-fields">{children}</div>
  </fieldset>
);

export default FormCard;
