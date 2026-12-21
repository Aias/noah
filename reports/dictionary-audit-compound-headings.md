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

| Status          | Groups |
| --------------- | -----: |
| restored        |    482 |
| already printed |   1156 |
| held            |      8 |
| candidate       |    108 |
| unpaired        |     43 |

The 482 restored groups stand in 425 entries. 8 of them needed the 1898 view because the print's joining words differ from the record's.

| Landing | Keys            | Groups | View gives the restored wording                                                                                             | Commit      |
| ------- | --------------- | -----: | --------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1       | A to E          |     95 | 40 of 40                                                                                                                    | 51262f9     |
| 2       | F to H          |     84 | 40 of 40, the first draw's Fasten read "upon one" and is held                                                               | dbbfa60     |
| 3       | I to O          |     78 | 40 of 40, the first draw's Manner waits for the sample reading's step 1260                                                  | c7f6b69     |
| 4       | P to R          |     77 | 40 of 40, Ray grass read from a crop two lines lower, below a figure caption                                                | 870bc13     |
| 5       | S to Z          |    104 | 40 of 40, Turn read from a crop joining the column foot to the next column's head, and Spirit viewed at its corrected place | eacc1f6     |
| 6       | outside the 447 |     44 | 44 of 44, every group viewed as its second witness, and Steam engine read from a crop below a figure                        | this commit |

## Held

- Elevator (Elevator head / Elevator leg / Elevator boot), hold `compound-headings-1-Elevator-repeated-head-rows`. Both page readings read "Elevator head, leg, and boot", and the restored heading passes every other check. The owner check fails row 11023, whose words the printed heading no longer holds.
- Fasten (To fasten a charge upon / To fasten a crime upon), hold `compound-headings-1-Fasten-printed-one`. Both page readings and a blind Opus view of the 1898 line read "upon one" before ", to make his guilt certain". The record's heading lacks "one".
- Grindstone (To hold one’s nose to the grindstone / To bring one's nose to the grindstone), hold `inserted-text-2-Grindstone-later-compounds-before-a-printed-quotation`. Both page readings and a blind Opus view of the 1898 line read "To hold, put, or bring one's nose to the grindstone". The printed heading gives "To put one's nose to the grindstone" back to the printed compound, and GCIDE's later compound of that name stands under the open hold.
- Out (Out upon! / Out on!), hold `compound-headings-1-Out-marks`. Both page readings and a blind Opus view of the 1898 line read "Out upon or on" before "equivalent to “shame upon!”". Restoring the printed text with plain names drops the two search names, which gone.ts reports as lost.
- Peach (Guinea peach / Sierra Leone peach), hold `compound-headings-1-Peach-row-without-owner`. Both page readings print "Guinea, or Sierra Leone, peach", and the restored heading passes the lexical and name checks. The owner check counts the row without an owner as bad, so the entry is held under the skill's owner-check rule.
- Polar (Polar body / Polar cell / Polar globule), hold `compound-headings-1-Polar-rewritten-compound`. The register marks the heading later-unattributed (survey hunk 27866). The blind view of the 1898 line could not find the record's definition words, because the printed definition differs.
- See (God you see / God him see / God me see), hold `compound-headings-1-See-repeated-names-row`. The printed heading keeps the names him and me and drops the repeated words "God" and "see" and the first "or", so the row's words no longer stand in the record and the owner check fails it.
- Tandem (Tandem bicycle / Tandem tricycle), hold `compound-headings-1-Tandem-row-without-owner`. The restored heading passes the lexical and name checks. The owner check counts the row without an owner as bad, so the entry is held under the skill's owner-check rule.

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

The planner then ran over every group of both pools at the searched places. Both readings set every name in full for 13 groups, which the ledger lists as already printed. Both readings set the same shortened wording for 22 groups, and a blind 1898 view confirms 21 of them, which are restored. Manilla stays a candidate: both page readings set "Manila cheroot or cigar", and the 1898 printing sets a different Manila entry there, so no 1898 view confirms the place the line search found.

## Remaining

Of the 447 groups both readings show shortened, 438 are restored (98.0%), 8 are held, and 1 waits on another batch: Manner (left to sample-reading-3, whose step 1260 corrects this heading). Candidates outside that pool: 103 that neither reading finds as the record words them, 3 in braced-headed entries, 1 where the two readings differ. The sample tables above show their likely kinds. Unpaired groups, with no page reading of their own: 22 in entries the two readings do not both pair, 21 in braced-headed entries.
