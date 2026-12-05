// Writes the icons of the site from the drawing of icons.mjs, then commit them: a test fails while
// they differ from it. Run it after each change of the drawing or its colors.
// - the install icons that public/manifest.json lists;
// - the home screen icon of iOS;
// - the tab icon, one ICO file that holds several sizes.

// Dependencies
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Constants
import {
  APPLE_TOUCH_ICON_FILE_NAME,
  APPLE_TOUCH_ICON_SIZE,
  FAVICON_FILE_NAME,
  FAVICON_SIZES,
  ICON_SIZES,
  ICONS_FOLDER_URL
} from './constants.mjs';

// Utils
import { encodeIco } from './ico.mjs';
import { drawBrandIcon, toIconFileName } from './icons.mjs';
import { encodePng } from './png.mjs';

const files = [
  ...ICON_SIZES.map(size => ({
    fileName: toIconFileName(size),
    bytes: encodePng(drawBrandIcon(size))
  })),
  {
    fileName: APPLE_TOUCH_ICON_FILE_NAME,
    bytes: encodePng(drawBrandIcon(APPLE_TOUCH_ICON_SIZE))
  },
  {
    fileName: FAVICON_FILE_NAME,
    bytes: encodeIco(FAVICON_SIZES.map(size => drawBrandIcon(size)))
  }
];

for (const { fileName, bytes } of files) {
  const fileUrl = new URL(fileName, ICONS_FOLDER_URL);
  await writeFile(fileUrl, bytes);
  console.log(`Wrote ${bytes.length} bytes to ${fileURLToPath(fileUrl)}`);
}
