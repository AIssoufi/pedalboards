// Constants
import { LINE_ICONS } from '../../../components/line-icon/constants';
import { CHECK_STATUSES } from '../../../utils/review/constants';

/** Title of the card */
export const CHECKS_TITLE = 'Automatic checks';

/** Text of a proposal that the API did not check, as an answered one */
export const NO_CHECK_TEXT = 'The checks run on the proposals that wait for a decision.';

/** Ids of the checks, as the API names them */
export const CHECK_IDS = Object.freeze({
  controls: 'controls', id: 'id', author: 'author', picture: 'picture'
});

/** Sentence of each check, by its id and its status */
export const CHECK_TEXTS = Object.freeze({
  controls: {
    pass: () => 'Every control has a name and a default between its min and max',
    fail: () => 'A control has no name, or a default outside its min and max'
  },
  idOfUpdate: {
    pass: ({ pluginId }) => `The id stays the same: ${pluginId}`,
    fail: ({ pluginId }) => `The plugin ${pluginId} is no longer on the site`
  },
  idOfNewPlugin: {
    pass: ({ pluginId }) => `The id is free on the site: ${pluginId}`,
    fail: ({ pluginId }) => `The id ${pluginId} is already taken on the site`
  },
  author: {
    pass: () => 'The author is the one who proposed the plugin',
    fail: () => 'The plugin is credited to another member'
  },
  picture: {
    none: () => 'The picture does not change',
    pass: ({ type, size }) => `The picture is a ${type} of ${size}`,
    fail: () => 'The picture is missing, too large, or of a type that the site refuses'
  }
});

/** Name of each type of picture that the site takes */
export const PICTURE_TYPE_NAMES = Object.freeze({
  'image/png': 'PNG',
  'image/jpeg': 'JPEG',
  'image/webp': 'WebP',
  'image/gif': 'GIF'
});

/** Name of a picture of another type */
export const UNKNOWN_PICTURE_TYPE = 'picture';

/** Bytes in a kilobyte and in a megabyte, as the size of a picture counts them */
export const KILOBYTE = 1024;
export const MEGABYTE = KILOBYTE * KILOBYTE;

/** Icon of each status of a check */
export const STATUS_ICONS = Object.freeze({
  [CHECK_STATUSES.pass]: LINE_ICONS.check,
  [CHECK_STATUSES.fail]: LINE_ICONS.warning,
  [CHECK_STATUSES.none]: LINE_ICONS.none
});

/** Side of the icon of a check, in pixels */
export const CHECK_ICON_SIZE = 16;
