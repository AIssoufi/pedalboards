// Constants
import { OFFICIAL_PAGE_TEXT, UNKNOWN_TEXT } from 'pedalboards-frontend/src/constants/plugin-facts';

/** Title and description of the card */
export const FACTS_CARD = Object.freeze({
  title: 'Where to get it',
  description: `Every field is optional. Left empty, a system, a price or a licence shows as “${UNKNOWN_TEXT}” on the site.`
});

/** Label, example and help of each text field of the card */
export const FACT_FIELDS = Object.freeze({
  officialUrl: {
    label: OFFICIAL_PAGE_TEXT,
    placeholder: 'https://...',
    hint: 'Left empty, the site says “No official page is known for this plugin.”'
  },
  licence: { label: 'Licence', placeholder: 'GPL-3.0-or-later' },
  package: {
    label: 'Download name',
    placeholder: 'MDA',
    hint: 'The same name on each plugin of one download. Leave empty if the plugin comes alone.'
  }
});
