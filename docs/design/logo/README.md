# Logo

The logo of Pedalboards, designed on 15 December 2026. The canvas page "Logo" of the design
canvas shows it whole (owner account).

## Decisions since this package (16 December 2026)

These win over the rest of this brief.

- **Social preview.** `pedalboards-frontend/public/social-preview.jpg` is a capture of the site,
  not the logo alone on the page colour (#421, which replaces the card of #409). It is
  https://pedalboards.issoufi.fr/plugins, signed out, with `prefers-color-scheme: dark`, in a
  1200 x 630 window at scale 1, the top of the page once the pictures of the pedals have loaded:
  the header with the logo, the title, the search, the category filters and the first row of
  pedals, saved as a JPEG of 1200 x 630. Its `og:image:alt` is "The catalogue of Pedalboards in
  its dark theme: the logo, a search bar, category filters and plugins shown as effect pedals".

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

## What it replaces

- The lit dot in front of the name, in the header of the site and in the sidebar of the admin.
  The screenshots and `design-source/` of the `redesign`, `admin` and `accounts` packages still
  show the dot: this package wins over them. The design canvas already shows the new mark on
  every screen.
- The favicon and the app icons of both apps (`public/favicon.ico`, `apple-touch-icon.png`,
  `icon-192.png`, `icon-512.png`).
- The e-mails keep their text logo, with no image, as decided in the `accounts` package.

## In this package

- `svg/`, `png/`, `favicon.ico`: the files of the table above.
- `screenshots/logo-board.png`: the "Logo" page of the canvas.
- `design-source/Logo.dc.html`: that page's source, for exact values. Never copy its structure.

## Tickets

1. #405 Site header: the mark in place of the lit dot.
2. #406 Site favicon, app icons and manifest.
3. #407 Admin: the mark in the sidebar, and the icons.
4. #408 The logo at the top of the README.
5. #409 The social preview redrawn with the new logo.
