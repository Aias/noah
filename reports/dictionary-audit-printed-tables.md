# Printed tables

Seven printed tables in six entries stand whole in native table markup, where the print sets them: Paper's table of trade names and sizes, Periodical's table of the periodic law, Bode's law under Law, the table of indices and numbers in Logarithm's note, Solar's tables of the major planets and the periodic comets, and Element's table of the elements. The record lacked Paper's table, kept only the title, heads and group I column of Periodical's, and set the other five in GCIDE's preformatted text. The owner's rulings of 21 and 22 December 2026 settle them, and the three holds on these tables are closed. Three other entries keep GCIDE's tables, each with a hold that names its question. The [ledger](dictionary-audit-printed-tables.jsonl) has a row for each of the ten entries with its readings, and for each restored table its markup, the markup it replaces and the register rows it changes.

## Markup

Each table uses `table`, a `caption` where the print sets a title, `thead`, `tbody`, `th` with `scope="col"` for a column head and `scope="row"` for the first cell of a row, and `td`. The record writes the print's characters as it does elsewhere: ½, ¼ and ¾ as fractions, × between sizes, formulas in `<div class="chform">` so their digits become subscripts, and the dash the periodic table sets for an empty place. Paper's empty cells keep the print's ". . .", and Solar's keep its dots. The dot leaders after Paper's trade names and Solar's planets, and the braces after the series numbers, around group VIII's pairs and after Logarithm's numbers, are layout, so the record leaves them out. An element cell sets the symbol over its weight, as `Li<br/>7`, and a group VIII cell sets its pair in four lines, as `Fe<br/>56<br/>Ni<br/>58.5`. Group VIII's head spans its two columns, and a series with a single dash or nothing in group VIII sets one cell across both. Solar's inclination head spans two columns over a row with the print's units, ° and ′, and each inclination splits into its degrees and minutes. Logarithm's row heads follow the numbers, as the print sets them. A title or head the print sets in small capitals takes plain capitals, as Paper's "TRADE NAME.", Periodical's "SERIES." and Solar's "I. — MAJOR PLANETS." do.

The parser already carried a native table whole inside a note and inside a compound's definition. The page's `InlineHtml` and the macOS build already put HTML that holds a table in a block wrapper, which scrolls sideways on a narrow page. Only `scope` was lost, because the attribute whitelist in `scripts/source-preprocessing.ts` dropped it. The whitelist keeps `scope="col"` and `scope="row"` on `th`. Two tests in `scripts/build-db.test.ts` check the restored tables. Periodical and Solar left the list of entries whose GCIDE tables stay preformatted in `scripts/source-typography.test.ts`. The application needed no new component, because the existing block wrapper and the table rules in `app/globals.css` show every table, as the page check below confirms.

## Placement

- Paper's table closes the noun's first note, after "But paper makers vary the size somewhat.", and the note "In the manufacture of books" follows it. The note stays one block, so no register owner moves.
- Periodical's table follows "The gaps in the table indicate the probable existence of unknown elements." inside Periodic law's definition, and the printed note "A similar relation had been enunciated in a crude way by Newlands" follows it. GCIDE's partial table is removed. GCIDE's later compound "Periodic table, Periodic table of the elements (Chem.)" stood between the printed definition and the partial table. It moves behind the printed note, before Periodic star, as later compounds move behind the printed quotation of the compound before them. Its register row, from survey hunk 27113, covered the compound and the partial table together. It now covers the compound alone, at owner `/homographs/0/content/10`.
- Bode's table stands inside Bode's law's definition, after "as follows: —", and the sentence "where each distance (line third) is the sum of 4 and a multiple of 3 … the true distances being given in the lower line." follows it inside the definition. GCIDE had closed the definition before its table and set that sentence outside it.
- Logarithm's table stands inside the note, after "thus," and before "Hence,", where GCIDE set its two rows.
- Solar's two tables stand inside the note that announces them, after "are exhibited in the following tables: —". GCIDE set them after the note as a field of their own, so Solar telegraph and Solar time each move one place up, from `/homographs/1/content/20` and `/homographs/1/content/21`. No register row stands in Solar.

## Transcription

Every cell rests on at least two readings that agree, and no cell is held.

| Table                  | Rows | Columns                                                                           | Readings compared                                                                     | Cells read from a crop |
| ---------------------- | ---: | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ---------------------: |
| Paper                  |   42 | trade name, printing, writing, drawing                                            | both page readings of page-reading-12, the sample reading, the 1898 strip             |                      2 |
| Periodical             |   12 | series, groups I to VII, group VIII in two                                        | both page readings of page-reading-13, the sample reading, 19 strips of the 1898 leaf |                      0 |
| Bode's law             |    6 | the nine planets                                                                  | both page readings of page-reading-10, the sample reading                             |                      0 |
| Logarithm              |    2 | five numbers and a row head                                                       | both page readings of page-reading-11, the sample reading                             |                      0 |
| Solar, major planets   |   10 | symbol, name, distance, period, eccentricity, inclination in two, diameter        | both page readings of page-reading-16, GPT-6.3-Astra on crops of both printings       |                     16 |
| Solar, periodic comets |   13 | name, period, greatest and least distance, inclination in two, perihelion passage | both page readings of page-reading-16, an enlarged crop of the head row               |                      2 |

In page-reading-12 and page-reading-13 the Sonnet file of each table's column is a byte-for-byte copy of the Fable file, so it counts once. The same holds for the columns of page-reading-7, -10, -11, -16 and -17.

All four readings of Paper's table set the 42 trade names alike and agree on 124 of the 126 size cells. GPT-6.3-Astra read enlarged crops of the two other cells' rows from both printings, in one call:

- Post, Packet, writing: Opus and the sample reading read 18½ × 11½, Fable read 18½ × 11¼, and the 1898 strip left the last fraction open. Astra reads 18½ × 11½ in both printings, certain in the 1898 printing.
- Pott, or Pot, writing: three readings read 15½ × 12½, and the 1898 strip left the last fraction open. Astra reads 15½ × 12½ in both printings, certain.

Archive.org's text of the 1913 printing has Paper's table, with rows such as "Royal, Double Super", and the periodic table's title. Its OCR garbles the fractions, so it shows only that the 1913 printing keeps both tables.

Both page readings and the sample reading of Periodical's table agree on the title, the bracketed line under it, the heads, the formulas and every series. Each series also agrees with at least two 1898 strips. The two strips that set series 12 run on into the note below the table and set the series itself alike. The one uncertain cell is the sample reading's "2[?]8" for Bi's weight, which the other readings set as 208. No cell needed a crop reading.

All three readings of Bode's table agree on its 54 cells. GCIDE set Mercury's distance as 5.9 where the print sets 3.9, and closed the rule under the second row with "—-". All three readings of Logarithm's table agree on its 12 cells, and the print sets "1,000" where GCIDE set "1000", with a period after each row head. Archive.org's text of the 1913 printing keeps both: "where each distance (line third) is the sum of 4 and a" after Bode's table, and "0 1 2 3 4 Indices or logarithms." in Logarithm's. The later-additions register had marked Bode's table and Logarithm's "1000" as later text. The print sets both, so those two rows moved to the [retired rows](dictionary-audit-classification-2-retired.jsonl) with their reasons.

Both page readings of Solar agree on every figure of both tables, and the record matched them. The Fable reading leaves out the symbol column and runs the dots of the Sun's empty cells into the leaders after its name, and the Opus reading leaves Neptune's second sign open. GPT-6.3-Astra read enlarged crops of the planets table from both printings, in one call. It sets every sign, figure, unit and dotted cell as the Opus reading and the record have them, and Neptune's signs as ♆ and ⯉, in both printings alike. The 16 cells the Fable reading lacks rest on the Opus reading and Astra's: nine symbols, the Sun's five dotted cells and the two units. The comets table's units rest on the Opus reading, which sets them over Encke's figures, and on an enlarged crop of its head row. Halley's perihelion passage keeps the record's 1835.9 where the print sets 1885.9, under the [decision](dictionary-audit-decisions.md) that rules the printed year a misprint.

## Page check

The database built from each landing has one table in Paper, Periodical, Law and Logarithm and two in Solar, with 46 header cells with `scope` in Paper's and 21 in Periodical's, and no later-text mark inside any table. The macOS dictionary source sets Paper's and Periodical's tables each in a `div`, and its XML is well formed. A development server and an isolated headless browser showed the five entries at 390 and 1440 pixels wide, and the page itself never overflows.

| Table                | At 390 pixels                   | At 1440 pixels                                |
| -------------------- | ------------------------------- | --------------------------------------------- |
| Paper                | scrolls, 428 pixels wide in 335 | fits                                          |
| Periodical           | scrolls, 524 in 358             | fits                                          |
| Bode's law           | scrolls, 493 in 358             | fits                                          |
| Logarithm            | fits                            | fits                                          |
| Solar, major planets | scrolls, 645 in 358             | scrolls by 5 pixels, 645 wide in a 640 column |

The trade names, series numbers, planets and comets stand in bold as row heads, the formulas show their subscripts, and Solar's signs show in the page's fonts.

## Element

Element's table is that of the 1907 printing: 75 rows from Aluminium to Zirconium, each with a symbol and one atomic weight. Its caption adds "[From the 1907 printing.]" to the printed title. The owner's ruling of 22 December 2026 asked first for the table of the 1913 printing, which has other weights in two columns, on oxygen 16 and on hydrogen 1. That page is closed, and its public text search shows a few lines around a name. It gives both weights of 24 rows that the record lacked, such as Gold's 197.2 and 195.7. With the record's own 15, Aluminium to Chromium, 39 rows are known whole. The text has lost both weights of nine rows (Cobalt, Columbium, Helium, Iron, Krypton, Magnesium, Osmium, Titanium and Tungsten) and one weight of Lead, Lithium, Oxygen, Rubidium and Thulium. In the rows of Gadolinium, Rhodium and Ytterbium the weight on hydrogen 1 fits only as a rounded number, so they do not count. The other rows are garbled or do not come up. A table with weights from both printings would mix two scales and two sets of measurements, so the complete older table stands.

All three page readings of the 1907 scan agree on every cell. Crops of both pages show the same 75 rows, the italics of the Latin names and the small capitals of the names after "See". The three "See" rows have no weight in print. The [ledger](dictionary-audit-printed-tables.jsonl) keeps the 1913 rows with the search and the words that show each one, and the [printing variants](dictionary-printing-variants.jsonl) show the change at Copper to Erbium.

GCIDE's own words stay in the table, marked as later: the rows Astatine, Europium, Einsteinium and Fermium (whose symbol GCIDE typed as iron's "Fe"), the head "C=12.000" with carbon's 12.000, and "(now Beryllium)" after Glucinum. So do its sentences on isotopes in the note above the table. Without the marked words the note and the table read as printed. GCIDE's reference "(see Beryllium)" at Columbium is an error and is gone. The 1913 text shows Erbium and Fluorine on consecutive lines, so Europium between them is GCIDE's. The eight other rows that GCIDE's table has and the 1907 table lacks are elements known by 1913, and they leave with the partial copy.

## Type specimens

Type's three blocks of specimens come from printed page 1558 of the 1895 printing. The ten face names stand each in its own face, from "Old English. Black Letter." to "Typewriter. Script." The alphabets stand in fourteen sizes from Brilliant to Great primer, and the page cuts them shorter from Small pica on: to x, v, s, o and n. The diagram of the point system has 21 bars, from 1 American to 20 Paragon. GCIDE had set all fourteen alphabets from a to z and the diagram as loose labels with a stroke for each bar.

Under the owner's ruling of 27 December 2026, the faces and the alphabets are tables of text in modern versions of the typefaces, and so are the 20 lines in 19 other entries that name their own type, such as Minion's and Script's. The diagram is a crop of the page, and its caption is text below it. The three page readings agree on every face name, size name and letter. They pass over the bars of the diagram, whose labels rest on the crop itself and on two closer readings. The text search of the 1913 printing finds "Old Style. French Elzevir.", a whole alphabet between Diamond and Pearl, and diagram labels such as "18 Great Primer" and "6 Nonpareil". The later-additions row for the diagram's labels had already moved to the [retired rows](dictionary-audit-classification-2-retired.jsonl), because both closer readings find the diagram on the page.

The sizes follow the points of the entry's own diagram, against small type of 6 points, the nonpareil in which the page sets its notes. A sample wider than its column shrinks to fit. The typefaces are free fonts chosen by eye from the crops:

| Sample                    | Font                         |
| ------------------------- | ---------------------------- |
| Old English, Black Letter | Manufacturing Consent        |
| Old Style                 | Goudy Bookletter 1911        |
| French Elzevir            | Playfair Display             |
| Boldface                  | Old Standard Bold            |
| Antique                   | Zilla Slab                   |
| Clarendon                 | Besley ExtraBold             |
| Gothic                    | Libre Franklin               |
| Typewriter                | Courier Prime                |
| Script                    | Pinyon Script                |
| German Text               | Grenze Gotisch               |
| Extended                  | Roboto Serif, widest setting |
| Ionic                     | Besley                       |

## Arranged text

The `arranged-text` batch sets again what the page arranges and the record had run together, so that it read as a string of loose letters, figures or names. [`dictionary-audit-arranged-text.jsonl`](dictionary-audit-arranged-text.jsonl) lists each edit with its printed page.

- **Letters and figures in a square or a row.** Word's square of five words stands beside its text as Abracadabra's triangle does. Determinant's nine numbers and Skew's two determinants stand between their bars. Determinant's expansion has all six terms, of which the record had lost parts of two. Figurate's points are a crop of the page, and its three lines of numbers are a table. Progression's rising numbers stand over its falling ones, which the record had as a formula that the site ran together ("246810108642"). That edit is in [the odd-text ledger](dictionary-audit-odd-text.jsonl).
- **Bars and roots.** Vinculum, Impedance, Subduplicate and Subtriplicate have the bar over the grouped letters (`<div class="vinc">`), and Unit and Impedance have the root sign.
- **Supplement tables, from the pages of the 1915 New International.** Hindu, Greek, Mohammedan and Jewish calendar, Morse code, Perpetual calendar and Legislature. The record had four of the perpetual calendar's 31 lines of years and five filled rows of Legislature's 22, so these two take the whole table of that dictionary and name it in the caption. The Jewish calendar has the page's Iyar, Tammuz, September 9, 1907 and September 21, 1933. A computed calendar gives the same day and class for all 36 Jewish years and the same column for all 212 years of the perpetual calendar.
- **Text that belongs elsewhere.** The chart of the geological series and its note stood under Geolatry, because the page sets the chart between two columns. They stand under Geology, whose first sense refers to them. A second copy of Monogram's caption and the menu label "Zimbabwe Menu" in Roller are gone.
- **Quotations inside a note or definition.** 23 quotations in Accomplish, Alembic, Anguish, Down, Fear, Octameter, Other, Parallelism and Tautology stand on their own lines, as the page sets them.

## Remaining

How many printed tables the record lacks altogether is unknown, because no pass has searched the page readings for tables.
