# Logo

The logo of Pedalboards, designed on 15 December 2026. The canvas page "Logo" of the design
canvas shows it whole (owner account).

## The idea

A lowercase p whose bowl is a pedal knob, turned up. The stem drops below the line like the
descender of a p, so the name sits on the bottom of the knob. The amber is the accent of the site;
the knob face is the ink used on amber. It replaces the lit dot in front of the name.

## Files

| File | Use |
| --- | --- |
| `svg/logo-dark-bg.svg` | Main logo on the dark theme: mark and name, name in `#F2F2F3` |
| `svg/logo-light-bg.svg` | Main logo on the light theme: name in `#17171A` |
| `svg/logo-mono.svg` | Mark and name in one colour, `currentColor` |
| `svg/mark.svg` | The mark alone, two colours, for both themes |
| `svg/mark-mono.svg` | The mark in one colour, `currentColor`, knob face cut out |
| `svg/icon.svg` | App icon: the mark on `#0C0C0E` |
| `svg/icon-maskable.svg` | Maskable app icon: the mark inside the safe circle |
| `svg/favicon.svg` | Favicon: the mark on a rounded dark tile |
| `favicon.ico` | 16, 32 and 48 px from `favicon.svg` |
| `png/icon-192.png`, `png/icon-512.png` | Manifest icons, from `icon.svg` |
| `png/icon-maskable-512.png` | Manifest icon with `"purpose": "maskable"` |
| `png/apple-touch-icon.png` | 180 px, from `icon.svg` |
| `png/logo-*.png`, `png/mark-1024.png` | For places that take no SVG (README, social preview) |

The name is Space Grotesk Bold drawn as outlines, so the files need no font.

## Colours

| Colour | Value | Token |
| --- | --- | --- |
| Mark | `#FFB224` | `--pb-accent` |
| Knob face | `#1A1206` | `--pb-on-accent` |
| Name on dark | `#F2F2F3` | `--pb-text` (dark) |
| Name on light | `#17171A` | `--pb-text` (light) |
| Icon background | `#0C0C0E` | `--pb-bg` (dark) |

## Rules

- Clear space around the logo: the width of the stem, a sixth of the mark height.
- Smallest size: the mark 16 px high, the logo with the name 20 px high.
- Keep the pointer as drawn, up and to the right. Do not stretch, rotate or recolour the mark,
  and add no glow, shadow or outline.
- The mark is the same on both themes; only the colour of the name changes.

## Tickets

1. **Header of the site.** Replace the lit dot (`.site-logo-led`) with the mark: an inline SVG
   from `svg/mark.svg`, 28 px square, `aria-hidden="true"`, right before the name. The name
   stays live text (`SITE_NAME`, Space Grotesk 700, 20 px) so the link keeps its accessible name
   and its hover colour, which changes the name only, never the mark. No gap between the SVG box
   and the name: the side space is in the viewBox. The baseline of the name lines up with the
   bottom of the knob (y 44 of 64). Remove `--pb-accent-glow` if nothing else uses it.
2. **Favicon and manifest.** Replace `public/favicon.ico`, `public/apple-touch-icon.png`,
   `public/icon-192.png` and `public/icon-512.png` with the files of this package, add
   `favicon.svg` with `<link rel="icon" type="image/svg+xml">` before the `.ico`, and add
   `icon-maskable-512.png` to `manifest.json` with `"purpose": "maskable"`.
3. **Admin.** The same mark in front of the name in the sidebar of the CMS, and the same icons.
4. **README and social preview.** Put the logo at the top of the README of the repository, with
   `<picture>` choosing `logo-light-bg` or `logo-dark-bg` by `prefers-color-scheme`, and redraw
   `social-preview.jpg` with the new logo.

The e-mails keep their text logo (no image), as decided for the accounts package.
