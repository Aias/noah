# Printed tables

Paper's table of trade names and sizes and Periodical's table of the periodic law now stand whole in native table markup, where the print sets them. The record lacked the first and kept only the title, heads and group I column of the second. The owner's ruling of 21 December 2026 on printed tables settles both, and the two holds that waited on it are closed. The [ledger](dictionary-audit-printed-tables.jsonl) has a row for each table with its readings and its markup, and for Periodical the partial table it replaces and the register row it changes.

## Markup

Each table uses `table`, a `caption` where the print sets a title, `thead`, `tbody`, `th` with `scope="col"` for a column head and `scope="row"` for the first cell of a row, and `td`. The record writes the print's characters as it does elsewhere: ½, ¼ and ¾ as fractions, × between sizes, formulas in `<div class="chform">` so their digits become subscripts, and the dash the periodic table sets for an empty place. Paper's empty cells keep the print's ". . .". The dot leaders after Paper's trade names and the braces after the series numbers and around group VIII's pairs are layout, so the record leaves them out. An element cell sets the symbol over its weight, as `Li<br/>7`, and a group VIII cell sets its pair in four lines, as `Fe<br/>56<br/>Ni<br/>58.5`. Group VIII's head spans its two columns, and a series with a single dash or nothing in group VIII sets one cell across both.

The parser already carried a native table whole inside a note and inside a compound's definition. The page's `InlineHtml` and the macOS build already put HTML that holds a table in a block wrapper, which scrolls sideways on a narrow page. Only `scope` was lost, because the attribute whitelist in `scripts/source-preprocessing.ts` dropped it. The whitelist now keeps `scope="col"` and `scope="row"` on `th`, and `PARSER_VERSION` is 47. A test in `scripts/build-db.test.ts` checks both tables, and Periodical leaves the list of entries whose GCIDE tables stay preformatted in `scripts/source-typography.test.ts`. The application needed no new component, because the existing block wrapper and the table rules in `app/globals.css` show both tables, as the page check below confirms.

## Placement

- Paper's table closes the noun's first note, after "But paper makers vary the size somewhat.", and the note "In the manufacture of books" follows it. The note stays one block, so no register owner moves.
- Periodical's table follows "The gaps in the table indicate the probable existence of unknown elements." inside Periodic law's definition, and the printed note "A similar relation had been enunciated in a crude way by Newlands" follows it. GCIDE's partial table is removed. GCIDE's later compound "Periodic table, Periodic table of the elements (Chem.)" stood between the printed definition and the partial table. It moves behind the printed note, before Periodic star, as later compounds move behind the printed quotation of the compound before them. Its register row, from survey hunk 27113, covered the compound and the partial table together. It now covers the compound alone, at owner `/homographs/0/content/10`.

## Transcription

Every cell rests on at least two readings that agree, and no cell is held.

| Table      | Rows | Columns                                    | Readings compared                                                                     | Cells read from a crop |
| ---------- | ---: | ------------------------------------------ | ------------------------------------------------------------------------------------- | ---------------------: |
| Paper      |   42 | trade name, printing, writing, drawing     | both page readings of page-reading-12, the sample reading, the 1898 strip             |                      2 |
| Periodical |   12 | series, groups I to VII, group VIII in two | both page readings of page-reading-13, the sample reading, 19 strips of the 1898 leaf |                      0 |

In page-reading-12 and page-reading-13 the Sonnet file of each table's column is a byte-for-byte copy of the Fable file, so it counts once.

All four readings of Paper's table set the 42 trade names alike and agree on 124 of the 126 size cells. GPT-6.3-Astra read enlarged crops of the two other cells' rows from both printings, in one call:

- Post, Packet, writing: Opus and the sample reading read 18½ × 11½, Fable read 18½ × 11¼, and the 1898 strip left the last fraction open. Astra reads 18½ × 11½ in both printings, certain in the 1898 printing.
- Pott, or Pot, writing: three readings read 15½ × 12½, and the 1898 strip left the last fraction open. Astra reads 15½ × 12½ in both printings, certain.

Archive.org's text of the 1913 printing has Paper's table, with rows such as "Royal, Double Super", and the periodic table's title. Its OCR garbles the fractions, so it shows only that the 1913 printing keeps both tables.

Both page readings and the sample reading of Periodical's table agree on the title, the bracketed line under it, the heads, the formulas and every series. Each series also agrees with at least two 1898 strips. The two strips that set series 12 run on into the note below the table and set the series itself alike. The one uncertain cell is the sample reading's "2[?]8" for Bi's weight, which the other readings set as 208. No cell needed a crop reading.

## Page check

The database built from the landed record has one table in each entry, with 46 header cells with `scope` in Paper's and 21 in Periodical's, and no later-text mark inside either table. The macOS dictionary source sets each table in a `div`, and its XML is well formed. A development server and an isolated headless browser showed both entries at 390 and 1440 pixels wide. At 390 pixels each table scrolls sideways inside its block (Paper's 428 pixels wide in 335, Periodical's 524 in 358) and the page itself does not overflow. At 1440 pixels both fit. The trade names and series numbers stand in bold as row heads, and the formulas show their subscripts.

## Remaining

Eight other entries keep GCIDE's table markup: Element, Hindu calendar, Law, Legislature, Logarithm, Perpetual calendar, Solar and Type. This batch did not compare them with the print, so how many of them differ from a printed table is unknown. Element's is held (`page-reading-7-Element-table`): the record has a later table of the elements, and the question is whether the printed one returns, which waits on the rows of the 1913 printing rather than on markup.
