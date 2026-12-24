/**
 * Widths where the rack and the selected pedal no longer fit side by side: under 948 pixels, which
 * are the 560 of the rack, the 300 of the selected pedal, the 24 between them and the 64 of the
 * margins of the page.
 */
export const STACKED_PANELS_QUERY = '(max-width: 947px)';

/** Order of the panels side by side, by the name of their prop: the rack, then its right column. */
export const SIDE_BY_SIDE_ORDER = Object.freeze(['rack', 'selectedPedal', 'installList']);

/** Order of the stacked panels: the selected pedal stays next to the chain, above the long rack. */
export const STACKED_ORDER = Object.freeze(['selectedPedal', 'rack', 'installList']);
