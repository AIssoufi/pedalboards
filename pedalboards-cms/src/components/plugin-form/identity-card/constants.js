/** Title and description of the card */
export const IDENTITY_CARD = Object.freeze({
  title: 'Identity',
  description: 'How the plugin is named and found on the site.'
});

/** Label, hint and example of each field of the card */
export const IDENTITY_FIELDS = Object.freeze({
  name: { label: 'Name', placeholder: 'MDA Overdrive' },
  label: {
    label: 'Label',
    placeholder: 'Short name printed on the pedal',
    hint: 'Leave empty to reuse the name'
  },
  brand: { label: 'Brand', placeholder: 'CAPS, MDA, TAP...' },
  version: { label: 'Version', placeholder: '1:0.0-1' },
  uri: { label: 'LV2 identifier (URI)', placeholder: 'http://example.org/plugins/my-plugin' },
  categories: { label: 'Categories', hint: 'The site lists the plugin under each category.' }
});

/** Name of the id, and what it is, for a new and for an edited plugin */
export const ID_TEXTS = Object.freeze({
  name: 'ID',
  pending: 'set from the name',
  newHint: 'Made from the name, it gives the address of the page.',
  editHint: 'Set at creation, it cannot change.'
});
