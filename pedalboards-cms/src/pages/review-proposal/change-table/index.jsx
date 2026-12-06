// Constants
import { COLUMN_NAMES, NO_FIELD_TEXT, TABLE_TITLES } from './constants';
import { PROPOSAL_KINDS } from '../../../utils/review/constants';

// Utils
import { toChangeRows, toFieldCountText } from './utils';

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
 * site shows now; for a new plugin, each field it fills.
 *
 * @param {ChangeTableProps} props
 * @returns {import('react').ReactElement} The card.
 */
const ChangeTable = ({ submission = null, plugin = null }) => {
  const isUpdate = submission?.kind === PROPOSAL_KINDS.update;
  const rows = toChangeRows({ submission, plugin });
  const title = isUpdate ? TABLE_TITLES.update : TABLE_TITLES.new;

  return (
    <section className="change-table" aria-labelledby="change-table-title">
      <div className="change-table-head">
        <h2 id="change-table-title">{title}</h2>
        <span className="change-table-count">{toFieldCountText(rows.length)}</span>
      </div>
      {rows.length === 0 ? (
        <p className="change-table-empty">{NO_FIELD_TEXT}</p>
      ) : (
        <table data-kind={isUpdate ? PROPOSAL_KINDS.update : PROPOSAL_KINDS.new}>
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
                {isUpdate && <td><span className="change-table-now">{now}</span></td>}
                <td><span className="change-table-proposed">{proposed}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
};

export default ChangeTable;
