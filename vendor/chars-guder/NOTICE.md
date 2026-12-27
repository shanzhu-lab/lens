# Notice

## `characters.json`

One entry for each of the 2420 characters, adapted from his page https://blogs.fu-berlin.de/andreasguder-hanzi/2000-schriftzeichen-etymographien/.

- Source: https://blogs.fu-berlin.de/andreasguder-hanzi/2000-schriftzeichen-etymographien/, saved on 2026-10-17.
- Author: Andreas Guder 顾安达.
- License: [`CC-BY-SA-4.0`](LICENSES/CC-BY-SA-4.0.txt), https://creativecommons.org/licenses/by-sa/4.0/, the license of his blog.
- Changed by chars-guder, https://github.com/shanzhu-lab/chars-guder: his page taken apart into one entry per character, his slips (typos, spacing, hashtags) set right, and the readings, components, their places and strokes, the kind of each glyph and the cross-references read from his prose and added beside it, those the review gives marked as such.

## `signifika.json`

His list of the most important Signifika, 61 entries, adapted from his page https://blogs.fu-berlin.de/andreasguder-hanzi/die-60-wichtigsten-signifika-der-chinesischen-schrift/.

- Source: https://blogs.fu-berlin.de/andreasguder-hanzi/die-60-wichtigsten-signifika-der-chinesischen-schrift/, saved on 2026-09-18.
- Author: Andreas Guder 顾安达.
- License: [`CC-BY-SA-4.0`](LICENSES/CC-BY-SA-4.0.txt), https://creativecommons.org/licenses/by-sa/4.0/, the license of his blog.
- Changed by chars-guder, https://github.com/shanzhu-lab/chars-guder: his table taken apart into one entry per Signifikum and form, and the characters he names in brackets and the older forms his prose uses added.

The places of the parts (`ids`) were first found in BabelStone's IDS, https://www.babelstone.co.uk/CJK/IDS.TXT of 2025-06-27,
by Andrew West (BabelStone), whose header says that IDS are facts, free to use without permission or attribution.
The strokes of the parts (`strokes`, `strokesLong`, `strokesIn`) are indices into the glyphs of https://github.com/shanzhu-lab/chars-makemeahanzi,
which is not part of this dataset.

## `schema/characters.schema.json` and `schema/signifika.schema.json`

The JSON Schema of each file, made from the types of https://github.com/shanzhu-lab/chars-guder.

- License: `MIT OR Apache-2.0`, [`MIT`](LICENSES/MIT.txt) or [`Apache-2.0`](LICENSES/Apache-2.0.txt), the license of the code of https://github.com/shanzhu-lab/chars-guder.
