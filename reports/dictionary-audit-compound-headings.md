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
| restored        |    438 |
| already printed |   1133 |
| held            |      8 |
| candidate       |    146 |
| unpaired        |     72 |

The 438 restored groups stand in 387 entries. 8 of them needed the 1898 view because the print's joining words differ from the record's.

| Landing | Keys   | Groups | View gives the restored wording                                                                                             | Commit      |
| ------- | ------ | -----: | --------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1       | A to E |     95 | 40 of 40                                                                                                                    | 51262f9     |
| 2       | F to H |     84 | 40 of 40, the first draw's Fasten read "upon one" and is held                                                               | dbbfa60     |
| 3       | I to O |     78 | 40 of 40, the first draw's Manner waits for the sample reading's step 1260                                                  | c7f6b69     |
| 4       | P to R |     77 | 40 of 40, Ray grass read from a crop two lines lower, below a figure caption                                                | 870bc13     |
| 5       | S to Z |    104 | 40 of 40, Turn read from a crop joining the column foot to the next column's head, and Spirit viewed at its corrected place | this commit |

## Held

- Elevator (Elevator head / Elevator leg / Elevator boot), hold `compound-headings-1-Elevator-repeated-head-rows`. Both page readings read "Elevator head, leg, and boot", and the restored heading passes every other check. The owner check fails row 11023, whose words the printed heading no longer holds.
- Fasten (To fasten a charge upon / To fasten a crime upon), hold `compound-headings-1-Fasten-printed-one`. Both page readings and a blind Opus view of the 1898 line read "upon one" before ", to make his guilt certain". The record's heading lacks "one".
- Grindstone (To hold one’s nose to the grindstone / To bring one's nose to the grindstone), hold `inserted-text-2-Grindstone-later-compounds-before-a-printed-quotation`. Both page readings and a blind Opus view of the 1898 line read "To hold, put, or bring one's nose to the grindstone". The printed heading gives "To put one's nose to the grindstone" back to the printed compound, and GCIDE's later compound of that name stands under the open hold.
- Out (Out upon! / Out on!), hold `compound-headings-1-Out-marks`. Both page readings and a blind Opus view of the 1898 line read "Out upon or on" before "equivalent to “shame upon!”". Restoring the printed text with plain names drops the two search names, which gone.ts reports as lost.
- Peach (Guinea peach / Sierra Leone peach), hold `compound-headings-1-Peach-row-without-owner`. Both page readings print "Guinea, or Sierra Leone, peach", and the restored heading passes the lexical and name checks. The owner check counts the row without an owner as bad, so the entry is held under the skill's owner-check rule.
- Polar (Polar body / Polar cell / Polar globule), hold `compound-headings-1-Polar-rewritten-compound`. The register marks the heading later-unattributed (survey hunk 27866). The blind view of the 1898 line could not find the record's definition words, because the printed definition differs.
- See (God you see / God him see / God me see), hold `compound-headings-1-See-repeated-names-row`. The printed heading keeps the names him and me and drops the repeated words "God" and "see" and the first "or", so the row's words no longer stand in the record and the owner check fails it.
- Tandem (Tandem bicycle / Tandem tricycle), hold `compound-headings-1-Tandem-row-without-owner`. The restored heading passes the lexical and name checks. The owner check counts the row without an owner as bad, so the entry is held under the skill's owner-check rule.

## Remaining

Of the 447 groups both readings show shortened, 438 are restored (98.0%), 8 are held and 1 remain for later landings. Candidates outside that pool: 121 that neither reading finds as the record words them, 23 shortened in one reading only, 1 where the two readings differ. Unpaired groups, with no page reading of their own: 50 in braced-headed entries, 22 in entries the two readings do not both pair.
