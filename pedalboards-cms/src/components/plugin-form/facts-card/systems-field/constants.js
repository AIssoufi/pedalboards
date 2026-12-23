// Constants
import { FORMAT_NAMES } from 'pedalboards-frontend/src/utils/plugin-systems/constants';
import { SYSTEM_NAMES } from 'pedalboards-frontend/src/constants/plugin-facts';
import { SYSTEM_FORMATS } from '../../../../utils/plugin-facts/constants';

/** Help under the systems */
export const SYSTEMS_HINT = 'Check a system to choose its formats.';

/** Systems of the group, as on the site: the id and the name of each one and of its formats */
export const SYSTEM_ROWS = Object.freeze([...SYSTEM_NAMES].map(([id, name]) => Object.freeze({
  id,
  name,
  formats: SYSTEM_FORMATS.get(id).map(format => ({ id: format, name: FORMAT_NAMES.get(format) }))
})));
