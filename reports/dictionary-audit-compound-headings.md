# Compound headings

The print often sets an alternative heading with its shared words once, as "Abstract or Pure mathematics" and "Panoramic, or Pantascopic, camera". The record spelled out every name ("Abstract mathematics or Pure mathematics"). This batch returns the printed text to those headings and keeps each complete name in `data-headword`, so the search names and compound ids stay as they were. The [ledger](dictionary-audit-compound-headings.jsonl) has a row for each of the record's 1,797 alternative-heading groups, with the record's markup before and after for each restored group.

## Method

The pool comes from the pronunciation track's count (part I, stage 4), which paired each group with both page readings of its column. Both readings show the print shortening 447 groups.

1. A group returns to the printed form when both readings give the same wording, word for word and mark for mark, and the wording expands to exactly the names the record holds.
2. Each column keeps the record's spelling and type and loses only the repeated words:
   - A shared opening stays in the first name, and each later column holds its own words (Pituitary's "Pituitary body or gland").
   - A shared ending stands once at the end in a column with an empty `data-headword` (Sugar's "Diabetes, or Diabetic, sugar").
   - A heading shared at both ends uses both forms (Back's "To put, or get, one's back up").
3. Where the print joins the names with a word the record lacks, or sets them in a way the shared-word pattern does not cover, the two readings and a blind Opus view of the group's line in the 1898 printing settle the heading. Finger's "Finger bowl or glass" gains its printed "or", and Go's "To go (well, ill, or hard) with" sets its shared opening in a column with an empty `data-headword`.
4. Before each landing a blind Opus view of an enlarged 1898 crop reads 40 random groups of the landing, located by the record's words before and after the heading. The view has to give the restored wording. The checks also compare every changed entry's compounds, headwords and search names before and after, run `gone.ts` over the whole record, and run the owner check of the later-additions register on every changed entry.

The letter case stays as the record has it. In 7 restored groups the print's letter case differs, and the ledger notes it under `caseNote`.

## Results

| Status             | Groups |
| ------------------ | -----: |
| restored           |    548 |
| already printed    |   1191 |
| later names marked |     46 |
| separated          |     12 |
| held               |      0 |
| candidate          |      0 |
| unpaired           |      0 |

The 548 restored groups stand in 474 entries. 8 of them needed the 1898 view because the print's joining words differ from the record's.

| Landing                     | Keys                     | Groups | View gives the restored wording                                                                                             | Commit  |
| --------------------------- | ------------------------ | -----: | --------------------------------------------------------------------------------------------------------------------------- | ------- |
| 1                           | A to E                   |     95 | 40 of 40                                                                                                                    | 51262f9 |
| 2                           | F to H                   |     84 | 40 of 40, the first draw's Fasten read "upon one" and is held                                                               | dbbfa60 |
| 3                           | I to O                   |     78 | 40 of 40, the first draw's Manner waits for the sample reading's step 1260                                                  | c7f6b69 |
| 4                           | P to R                   |     77 | 40 of 40, Ray grass read from a crop two lines lower, below a figure caption                                                | 870bc13 |
| 5                           | S to Z                   |    104 | 40 of 40, Turn read from a crop joining the column foot to the next column's head, and Spirit viewed at its corrected place | eacc1f6 |
| 6                           | outside the 447          |     44 | 44 of 44, every group viewed as its second witness, and Steam engine read from a crop below a figure                        | ffeee8b |
| inserted-text-3             | held groups and Circular |      6 | 4 of 4 viewed, See read in the rule-3 view, Polar set from the 1913 printing                                                | f07bb06 |
| pronunciation-third-reading | Fasten and Out           |      2 | 2 of 2, from the views of landing 2 and rule 3                                                                              | dfd37f8 |
| later-text-rulings          | Grindstone               |      1 | 1 of 1, from the views of landing 3 and rule 3                                                                              | 5593f96 |
| later-marks-d               | Hop                      |      1 | 1 of 1, from two 1898 readings on file                                                                                      | f04c486 |
| later-text-rulings-2        | outside the 447          |     38 | 37 of 37 viewed, Manilla read from Gutenberg's 1913 text                                                                    | b974ff8 |
| later-text-rulings-2        | outside the 447          |     17 | Gutenberg book 670, no 1898 page                                                                                            | f8630b4 |
| later-text-rulings-2        | outside the 447          |     12 | separated, not shortened                                                                                                    | af48cb8 |

## Held

No group is held.

Inserted-text-3 settled five held groups. Elevator's and See's register rows marked GCIDE's repeated words, and See's also the printed "him, or me, etc.", so they are removed. Peach's row retired with fb9cd94, which had taken its words out of the record, and Tandem's became the row of its Supplement sense. Polar's record follows the 1913 printing, which sets "Polar body, cell, or globule (Biol.), a minute cell which separates ..." (Gutenberg's 1913 text and archive.org's scan), so the heading takes that shortened form and keeps the name Polar globule. Circular's joining "or" stood inside its second column, as GCIDE 0.53 marks it, so its search name was "or circular letter". The heading now reads "Circular note or letter" with the "or" between the columns.

Under the ruling of 2026-12-21 that compound names follow the print, Fasten's heading reads "To fasten a charge, or a crime, upon one" with the names To fasten a charge upon one and To fasten a crime upon one, and Out's reads "Out upon or on!" with the names Out upon and Out on. The search names that only the record's earlier headings gave, "to fasten a charge upon", "to fasten a crime upon", "out upon!" and "out on!", go.

Under the ruling of 2026-12-21 that later compounds standing before a printed quotation follow it, GCIDE's To put one's nose to the grindstone and To keep one's nose to the grindstone follow Sir T. North's quotation. Grindstone's heading then reads "To hold, put, or bring one's nose to the grindstone" with the names To hold, To put and To bring one's nose to the grindstone. GCIDE's later compound keeps its own name, so To put one's nose to the grindstone names two compounds of the entry.

Hop's heading reads "Hop, skip (or step), and jump" in both page readings and two readings of the 1898 printing, so its names are Hop, skip, and jump and Hop, step, and jump. The search names that only the record's earlier heading gave, "hop, skip and jump", "hop, step and a jump" and "hop, step and jump", go. Oenanthic's group holds one printed name, Œnanthic acid, and GCIDE's later "oenanthic acid", which the later-additions register marks.

## Outside the 447

The count found 83 groups in one reading only. That reading sets 23 of them shortened, and the other reading has no line the count paired. A blind Opus view of each group's line in the 1898 printing gives the shortened wording for all 23, so 23 are restored with the view as their second witness. The one reading that pairs the other 60 sets every name in full.

The count paired neither reading with 121 groups, and it leaves out the 51 groups in braced-headed entries. A line search over each group's column, the column before it and the six after it found the lines of both readings that best match the group's words. A random 30 of each pool (seed 20261226) were read by hand against both readings:

| Kind                                       | Of the 121 | Of the 51 | Restored |
| ------------------------------------------ | ---------: | --------: | -------: |
| as printed                                 |          3 |        15 |        0 |
| a shortening the pattern misses            |          6 |         8 |       11 |
| shortened, with the names in another order |          2 |         0 |        0 |
| names the print lacks                      |         13 |         2 |        0 |
| a group that runs over definition text     |          3 |         0 |        0 |
| not located in the page readings           |          3 |         5 |        0 |

The planner then ran over every group of both pools at the searched places. Both readings set every name in full for 13 groups, which the ledger lists as already printed. Both readings set the same shortened wording for 22 groups, and a blind 1898 view confirms 21 of them, which are restored. Manilla had no 1898 view, because the 1898 printing sets a different Manila entry there, and it is restored with the groups read by hand below.

## Groups outside the count, read by hand

The 150 groups left open were read one by one against both page readings, Gutenberg's 1913 text and Gutenberg book 670 (the 1913 Supplement). Two of them, Hop's "Hop, skip (or step), and jump" and Oenanthic's "Œnanthic acid", went to the later-marks batch.

The first landing restores 38 main-text headings in 34 entries that both page readings set shortened. A blind Opus 5.6 view of the 1898 line agrees on 37 of them. Manilla's rests on Gutenberg's 1913 text, because the 1898 printing sets a different Manila entry.

- **Four names in four parts.** The print sets "Polar, or Polaric, opposition or contrast", "Voltaic or Galvanic circuit or circle", "To be, or To stand, a tiptoe or on tiptoe" and "To set, or To put, up, or down, one's staff". Each has two shared parts, so three names stand in `data-headword` and the fourth in `data-alias`.
- **The printed order.** The record set Circle's "Voltaic circuit or Voltaic circle" and Let's "To let fly or To let drive" the other way round from the print, and its register rows marked the printed first name as later. Those rows are retired.
- **Later names beside a shortened heading.** Where GCIDE added a name to a heading the print shortens, the printed parts take the printed form and the added name stays in full under an exact row: Graduated, Incandescent, Flag, Measure, Rack, Reach, Tenter and Logarithm.

The second landing restores 17 headings of the 1913 Supplement in 14 entries, which no page reading covers. Gutenberg book 670 sets each one shortened, and archive.org's text of the 1913 printing agrees on 14 of them. Its search does not reach the other 3, which rest on Gutenberg's text alone: Gapeseed, Grolier, Hallstattian. Wagering contract, which the register had marked as later text, is a Supplement compound.

34 groups stand as printed. All fours, Fine, Geometrical, Heliocentrical, Louvre and Dongola set shortened parts without their complete names, which they gain in `data-headword`. Two parts keep the printed word alone, because the complete name is a compound of another entry (Go's To go on all fours and Longitude's Heliocentric longitude). Gripe's heading had taken in the article that opens its definition, "a miser; a niggard."

In 46 groups GCIDE added a name the print lacks, such as "Kept woman, " beside the printed "Kept mistress". The name stays in full under an exact register row. 33 of them had such rows, and the landing sets exact rows for the other 13.

The third landing separates 12 groups that were no alternative headings at all. The record had closed the heading only after a later compound, so everything from "Flying machine" to "Flying torch" stood in one heading of twelve names with their definitions inside it. Each compound now has its own heading, as both page readings set it: Fern, Field, Flat, Flying, Fly, Foot, Function, Hold, Ill, Parallel, Proper and Slight. No other heading in the record runs over a definition.

## Remaining

Of the 447 groups both readings show shortened, 447 are restored (100.0%). Candidates outside that pool: none. Unpaired groups, with no page reading of their own: none.
