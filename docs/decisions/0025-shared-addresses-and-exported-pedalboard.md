# 0025. Shared addresses and the exported pedalboard

- Date: 2026-12-23
- Status: Accepted

## Context

- A visitor without an account shares a pedalboard or a comparison by its address, and exports a
  pedalboard as a JSON file. The API keeps none of them: an address already sent works only while
  the page still reads its shape, and a file already saved keeps the shape of its day.
- Only the code and the design packages of `docs/design/`, now removed
  ([#443](https://github.com/AIssoufi/pedalboards/issues/443)), said what these shapes are.

## Decision

The site keeps these three shapes, as the code has them.

### A shared chain: `/board?name=<name>&chain=<id>,<id>~off`

- `chain` lists the ids of the plugins from the guitar to the amp, separated by commas. `~off`
  ends the id of a bypassed pedal. The commas stay readable; the name and each id are encoded.
- The presence of `chain`, even empty, makes the page show the shared board, read only, in place
  of the board of the visitor.
- A link may be edited by hand, so the page repairs it: a missing name takes the default one, a
  long one is cut, and blank, repeated or extra pedals are dropped. A chain longer than
  `MAX_CHAIN_LENGTH` reads as empty. The page leaves out the ids that the API does not know.
- Code: `pedalboards-frontend/src/utils/board-link/`.

The page of a public board of a member, `/b/:slug`, is another address
([0018](0018-link-previews-of-the-public-pedalboards.md)).

### A comparison: `/compare?ids=<id>,<id>,<id>`

- `ids` lists the plugins in the order of their columns, each once, 4 at most
  (`MAX_COMPARE_COUNT`). Without a plugin, the address is `/compare`.
- Blank, repeated and extra ids are dropped, an unknown one shows no column, and a value of more
  than 2,000 characters reads as none.
- Code: `pedalboards-frontend/src/utils/compare-link/`.

### The exported JSON

```json
{
  "name": "Funky wah rig",
  "chain": [
    { "position": 1, "plugin": "abgate", "uri": "http://example.com/plugins/abgate", "enabled": true },
    { "position": 2, "plugin": "rkr-distortion", "enabled": false }
  ]
}
```

- `position` starts at 1, at the guitar. `plugin` is the id of the plugin in the catalogue.
  `enabled` is `false` for a bypassed pedal.
- `uri` is the LV2 identifier of the plugin, there only when the catalogue has one.
- The file is named after the board, such as `funky-wah-rig.json`, or `pedalboard.json` when its
  name has no Latin letter nor digit.
- Code: `buildBoardExport` and `toBoardFileName`, in `pedalboards-frontend/src/pages/board/utils.js`.

## Alternatives considered

- **Leave the shapes to the code alone**: nothing there says that links already sent and files
  already saved depend on them, so a rename would look harmless.

## Consequences

- A change of the shape of an address breaks the links already shared, unless the page still reads
  the former one: such a change needs a new record.
- The site exports the JSON and does not import it: a new field may be added, but a program
  written for the file reads the names above.
