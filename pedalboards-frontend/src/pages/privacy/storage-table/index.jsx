// Dependencies
import { Fragment } from 'react';

// Constants
import {
  NEEDED_TEXT, STORAGE_ENTRIES, STORAGE_TABLE_COLUMNS, STORAGE_TABLE_LABEL
} from './constants';

// Style
import './style.scss';

/**
 * Table of the cookies and the browser storage that the site sets: the name, the kind, the
 * purpose, how long each stays, and whether the site needs it. On a narrow screen the table
 * scrolls sideways inside a region that the keyboard can focus.
 */
const StorageTable = () => (
  // A region that scrolls takes the focus, so that the keyboard can scroll it (WCAG 2.1.1)
  // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
  <div className="storage-table-frame" role="region" aria-label={STORAGE_TABLE_LABEL} tabIndex={0}>
    <table className="storage-table">
      <caption className="visually-hidden">{STORAGE_TABLE_LABEL}</caption>
      <thead>
        <tr>
          {STORAGE_TABLE_COLUMNS.map(column => <th key={column} scope="col">{column}</th>)}
        </tr>
      </thead>
      <tbody>
        {STORAGE_ENTRIES.map(({ names, kind, purpose, kept }) => (
          <tr key={names.join()}>
            <th scope="row" className="storage-table-names">
              {names.map((name, index) => (
                <Fragment key={name}>
                  {index > 0 && ', '}
                  <code>{name}</code>
                </Fragment>
              ))}
            </th>
            <td>{kind}</td>
            <td>{purpose}</td>
            <td>{kept}</td>
            <td><span className="storage-table-needed">{NEEDED_TEXT}</span></td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default StorageTable;
