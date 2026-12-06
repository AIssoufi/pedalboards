/** Side of the icon, in pixels, unless its caller sets another */
export const ICON_SIZE = 18;

/** View box of the icon, drawn on a 24-pixel grid */
export const ICON_VIEW_BOX = '0 0 24 24';

/** Lines of each icon of the admin, drawn as in its design, on the 24-pixel grid */
export const LINE_ICONS = Object.freeze({
  /** A list: the plugins */
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  /** A plus: add a plugin */
  plus: 'M12 5v14M5 12h14',
  /** A ticked box: the review queue */
  review: 'M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11',
  /** Two people: the members */
  members: 'M12.5 8a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5',
  /** An eye struck through: the hidden boards */
  eyeOff: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM4 4l16 16',
  /** A circle with a bar: nothing to check */
  none: 'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0zM8 12h8',
  /** A plug, for the plugins of an author */
  plug: 'M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0V8zM12 18v4',
  /** An arrow out of a box: a link that leaves the admin */
  external: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  /** An arrow out of a door: sign out */
  signOut: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3',
  /** Three bars: the menu of a phone */
  menu: 'M4 6h16M4 12h16M4 18h16',
  /** A magnifying glass: search */
  search: 'M18 11a7 7 0 1 1-14 0a7 7 0 1 1 14 0zm2 9-3.5-3.5',
  /** A pencil: edit */
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4',
  /** A bin: delete */
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  /** An arrow out of a tray: upload a picture */
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
  /** A tick: done */
  check: 'M5 12.5l4.5 4.5L19 7.5',
  /** A cross: close or remove */
  close: 'M6 6l12 12M18 6L6 18',
  /** A triangle with a mark: a warning */
  warning: 'M12 3 2 20h20L12 3zM12 10v4M12 17v.01',
  /** A head and shoulders: a person without initials */
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0'
});
