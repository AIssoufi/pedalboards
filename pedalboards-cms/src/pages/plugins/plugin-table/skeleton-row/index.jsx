// Constants
import { SKELETON_CELLS } from './constants';

// Style
import './style.scss';

/**
 * Grey row in the shape of a plugin row, with a shimmer, that holds the place of a row while the
 * plugins load. Screen readers skip it: the count of the list announces the waiting.
 *
 * @returns {import('react').ReactElement} The row.
 */
const SkeletonRow = () => (
  <tr className="skeleton-row" aria-hidden="true">
    {SKELETON_CELLS.map(shapes => (
      <td key={shapes.join('-')}>
        <span className="skeleton-row-shapes">
          {shapes.map((shape, index) => (
            // eslint-disable-next-line @eslint-react/no-array-index-key -- a fixed list that repeats a shape
            <span key={`${shape}-${index}`} className={`skeleton-row-shape ${shape}`} />
          ))}
        </span>
      </td>
    ))}
  </tr>
);

export default SkeletonRow;
