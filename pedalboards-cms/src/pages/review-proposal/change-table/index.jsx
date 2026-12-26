// Components
import FieldValue from './field-value';
import OpenPageLink from './open-page-link';

// Constants
import {
  COLUMN_NAMES, NO_FIELD_TEXT, OFFICIAL_PAGE_FIELD, TABLE_TITLES
} from './constants';
import { PAGE_SIDES } from './open-page-link/constants';
import { PROPOSAL_KINDS } from '../../../utils/review/constants';

// Utils
import { toChangeRows, toFieldCountText, toOtherFieldsText } from './utils';

// Style
import './style.scss';

/**
 * Props of ChangeTable.
 *
 * @typedef {Object} ChangeTableProps
 * @property {Object | null} [submission] - The proposal, with its kind and its fields.
 * @property {Object | null} [plugin] - Its plugin on the site, for an update.
 */

/**
 * Card of what a proposal holds: for an update, each changed field and control beside what the
 * site shows now; for a new plugin, each field it fills. An official page can be opened from its
 * row, and a sentence under the table names the fields without a row.
 *
 * @param {ChangeTableProps} props
 * @returns {import('react').ReactElement} The card.
 */
const ChangeTable = ({ submission = null, plugin = null }) => {
  const isUpdate = submission?.kind === PROPOSAL_KINDS.update;
  const rows = toChangeRows({ submission, plugin });
  const title = isUpdate ? TABLE_TITLES.update : TABLE_TITLES.new;
  const hasRows = rows.length > 0;
  const otherFieldsText = hasRows ? toOtherFieldsText({ submission, plugin }) : '';

  return (
    <section className="change-table" aria-labelledby="change-table-title">
      <div className="change-table-head">
        <h2 id="change-table-title">{title}</h2>
        <span className="change-table-count">{toFieldCountText(rows.length)}</span>
      </div>
      {!hasRows && <p className="change-table-empty">{NO_FIELD_TEXT}</p>}
      {hasRows && (
        <table>
          <thead>
            <tr>
              <th scope="col">{COLUMN_NAMES.field}</th>
              {isUpdate && <th scope="col">{COLUMN_NAMES.now}</th>}
              <th scope="col">{COLUMN_NAMES.proposed}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({
              key, label, now, proposed
            }) => (
              <tr key={key}>
                <th scope="row">{label}</th>
                {isUpdate && (
                  <td>
                    <FieldValue text={now ?? ''} side={PAGE_SIDES.now} />
                    {key === OFFICIAL_PAGE_FIELD && <OpenPageLink address={now} side={PAGE_SIDES.now} />}
                  </td>
                )}
                <td>
                  <FieldValue text={proposed} side={PAGE_SIDES.proposed} />
                  {key === OFFICIAL_PAGE_FIELD && <OpenPageLink address={proposed} side={PAGE_SIDES.proposed} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {otherFieldsText && <p className="change-table-others">{otherFieldsText}</p>}
    </section>
  );
};

export default ChangeTable;
