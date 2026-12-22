# Column-foot lines

Some columns' last printed line never had a blind reading, because the crop given to the readers ended too close to it. This batch checked the foot of all 4,608 columns on the 1,536 dictionary pages. At least one of the three readings on file (the two page readings and the third reading) lost or cut short the last line in 53 columns, and all three did in 27. Each of the 53 lines has been read from a new crop by Opus and GPT-6.3-Astra. The record already set 50 of them as printed. The other three, in Indium, Lee and Rily, are corrected, and so is Mellitic's formula on the line above one of them. Nothing is held. The [ledger](dictionary-audit-column-foot-lines.jsonl) has a row for each column, correction and earlier ruling.

## Corrections

Both readers set each line alike, on an enlarged crop of the main scan and on a strip of the 1898 printing.

| Entry    | Page     | Print                                                 | The record lacked                               |
| -------- | -------- | ----------------------------------------------------- | ----------------------------------------------- |
| Indium   | v1-n858  | soft, malleable, and easily fusible                   | the comma after "malleable"                     |
| Lee      | v1-n945  | Lee gauge. See Gauge, n. (Naut.). — Lee shore         | the period after "(Naut.)"                      |
| Mellitic | v1-n1015 | C₆·(CO₂H)₆                                            | the dot in the formula                          |
| Rily     | v2-n289  | Ri′ly (rī′ly̆), a. Roily. [Prov. Eng. & Colloq. U. S.] | the pronunciation, and the space inside "U. S." |

Mellitic's dot stands on the line above the column's last. Page reading 1 and the third reading had set it, page reading 2 had left it out, and no difference was listed, because the comparison ignores such marks. The record writes the dot between the groups of a formula as a period, as in its 166 other formulas that have one, so it reads C₆.(CO₂H)₆.

Gutenberg's 1913 text shares the record's reading in all four, with a question mark for Rily's pronunciation. Archive.org's text of the 1913 printing shows Lee's period, a pronunciation after Rily and the space in its label. It does not show the mark after Indium's "malleable", and it garbles Mellitic's formula. Indium's two rows in the [later-additions register](dictionary-later-additions.jsonl), "of atomic number 49, " and " (valence +3)", stand elsewhere in the definition and are unchanged. The other three entries have no rows.

## Why the lines were lost

The script that cut the columns ends each last crop in one of two places, whichever is higher:

- **The footer limit**, 5 pixels above the highest word it takes for the pronunciation key at the foot of the page. The key and the rule above it tilt, so the limit can cut the last line of a column on the higher side. The script also takes "all" for a key word. On v2-n289, the "all" in Righteousness's "at all times" set the limit, and all three columns lost their last line.
- **Six pixels below the last row of ink.** Where the last line is short, such as Enjoyment's "happiness; felicity; delight.", its lower rows can hold too little ink to count, and the crop ends inside the line.

The readers were told to skip a line cut off at the edge of a crop, and no later crop repeats a column's last line.

## How the columns were found

| Test                                                                                | Columns flagged | Affected columns among them |
| ----------------------------------------------------------------------------------- | --------------: | --------------------------: |
| Ink across the footer limit, the test of the earlier count                          |              94 |                          11 |
| A recognized line above the key whose word boxes reach below the limit              |              67 |                          46 |
| The last recognized line of every column, set beside the last lines of each reading |              58 |                          49 |

The earlier count's 66 columns on the first 1,100 pages come out the same, and the other 436 pages add 28. In 82 of the 94, the ink across the limit is the key or the rule above it, and the column's last line lies whole inside the crop. The word boxes find 56 columns the ink test missed, Light's on v1-n956 among them. Both of these tests pass over the 1,359 columns whose crop ends above the limit. The third test covers every column. It adds seven, Check, Conceit, Enjoyment, Galiot, Martyr, Neutral and Trachea, and every reading had lost Check's and Conceit's. Limited to the last three lines of each reading, it flags every line in the ledger that a reading lost, and the other columns it flags have their last line in the readings, mostly above a caption.

The second and third tests need the scan's recognized words. For 63 columns the words show fewer than two lines at the foot. On 60 of them the crop runs to the foot of the page, so it cannot cut the last line. The other three end in a picture.

## Readings

Opus and Astra read 63 crops of the main scan blind, in four calls each, with room below the last line. They agree on the words of every last line but one. In Amend's "into a more perfect state", Astra could not read the first letter, and Opus reads it as the record does. Strips of the 1898 printing followed, for the four corrections and for two columns, Portague's on v2-n163 and Puffer's on v2-n207, where the corner of another leaf covers part of the foot on the scan. The 1898 printing sets both feet as the record does.

## Earlier rulings

Every ruling the page readings and the third reading made on a difference at the foot of these columns was read again against the crop, and none is reversed. Where a reading had lost the line, the rulings kept the record's words, and the crops show those words printed. Four of the rulings gave another reason or left a question, which the crops now answer. The ledger names them with the two at Lee:

- **Hospitality.** The ruling took "act or practice of one who is hospitable; reception and" for a revision of the 1913 printing. The main printing sets it.
- **Righteousness.** The ruling left open whether a later printing added the quotation from Ps. cvi. 3. The main printing sets it.
- **Indium.** One ruling took the line for a later addition, and one had no stated reason. The line is printed.

## Figures

The [illustrations register](dictionary-audit-illustrations.jsonl) gains the printed figures of Niche, Ptenoglossa, Lung and Ear. The register is far from complete. The first page reading alone marks about 3,600 captions on 1,186 pages, and the register has 177 figures.
