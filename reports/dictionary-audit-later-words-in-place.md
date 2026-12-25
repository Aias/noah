# Later words in place

The user ruled on 2026-12-21 that text added after 1913 stays in the record, marked, so the site can show the 1913 text alone or with the digitization's additions. Later words stay where GCIDE set them, under a register row that marks them, wherever taking them out keeps the printed text. Earlier batches had taken GCIDE's words out of printed clauses, sentence ends and etymologies and kept them in register rows with `later`. This batch returns the words of 962 of those 1,175 rows to their places in 798 entries, where 993 span rows mark them, and closes 17 holds. The [ledger](dictionary-audit-later-words-in-place.jsonl) has a row for each of the 1,175 with its disposition.

| Entry     | Print                                           | Record, with the later words in bold                                         |
| --------- | ----------------------------------------------- | ---------------------------------------------------------------------------- |
| Silver    | domestic utensils made of silver.               | domestic utensils made of **a base metal coated with** silver.               |
| Lecherous | addicted to lewdness; lustful;                  | addicted to lewdness; **excessively** lustful;                               |
| Nankeen   | manufactured at Nankin, in China.               | manufactured at Nankin (**Nanjing**), in China.                              |
| Blarney   | a village and castle near Cork.                 | a village and castle near Cork **in Ireland**.                               |
| Muezzin   | [Written also mouezzin, mueddin, and muwazzin.] | [Written also mouezzin, mueddin, **muazzin**, **mu’adhdhin**, and muwazzin.] |

## What changes for a reader

- **The returned words read as added after 1913.** The site and the macOS dictionary tint them, and a view of the 1913 text hides them.
- **Marks around the words stay visible.** The build marks a run from its first word to its last, so punctuation GCIDE set around its words stays in the 1913 view, where Nankeen reads "Nankin (), in China." 392 of the 993 marked runs carry such a mark, and 49 more runs are marks alone, such as the parenthesis GCIDE set after Earwig's printed "Euplexoptera".
- **Search names stay as they were.** Later spellings such as Muezzin's "muazzin" and Drosky's "droshky" stand in their lists again, and `gone.ts` reports no lost name.

## How each run was placed and checked

1. The pool is every register span row that carries `later` outside the `modernized` category: 603 from inserted-text-2, 552 from restored-wording-2, 12 from inserted-text-3, 7 from the later-spelling batch, and -ine's "pyridine" from the sample reading.
2. Each row's GCIDE wording was matched to the runs the removing change took out, read from that batch's ledger or commit. A returned run takes that markup exactly. 27 runs that the matching could not place, such as Firework's, Nylgau's and Rabbit's, were placed by hand from the same change.
3. For every changed entry, deleting the returned runs from the new record gives back the record before the batch byte for byte. A row returns only when all its runs place, and an entry changed since the removal takes its runs only where the printed text around them still matches.
4. Each changed entry was built with the register before and after the change. The newly marked words had to be exactly the returned ones, with every other span unchanged. The register test, the owner check and `gone.ts` ran on each landing.

## Dispositions

| Disposition       | Rows | Meaning                                                                                                  |
| ----------------- | ---: | -------------------------------------------------------------------------------------------------------- |
| Returned in place | 1037 | The words stand where GCIDE set them, marked by 1,100 rows, one for each run.                            |
| Rewording         |   96 | GCIDE's words take the place of printed words, a printed capital or a printed mark, so the print stands. |
| Left out          |   42 | The words cannot stand in place beside the printed text, or the build cannot mark them there.            |

Rewording and left-out rows keep GCIDE's wording in `later`. The 42 left out are these:

- **5 of the 80 runs that repeat a word of their owner.** later-marks-b returned 74 in 67 entries, such as Sarracenia's four "Sarracenia" and Krameria's second "Kramer", under exact rows that name the occurrence, and checked that deleting each gives back the entry byte for byte. Indeterminate, Nitric and Stringy lost the printed words around their runs, and Martin's two runs end on a space inside the markup of a printed name. Later-text-marks returned Knit's "(Comus)", which stands in a quotation's credit.
- **21 repeat a word the print sets once between commas.** Mange's GCIDE wording "(Psoroptes equi or Dermatodectes equi)" cannot stand beside the printed commas of "(Psoroptes, or Dermatodectes, equi)".
- **7 come with a change GCIDE made to the printed words beside them**, such as Obscurity's synonym label before printed synonyms and Palm Sunday's "the" for the printed "our Savior’s".
- **3 stand in compound headings**, which follow the print.
- **6 fail single checks.** Luny's "and looney" would make the search name "looney" ambiguous with Loony. Aard-wolf's run would return the entry to an older ledger state whose kept later text the register test reads across printed words. Freightage's row is `uncertain`, which the build does not mark. Itinerancy's run is a numeral the build reads as a new heading. Pavise's row did not place in full, and Cotyloidal's run would change how the build marks other later text in its entry.

Rewording rows whose printed stretch a returned run now divides take the record's words for that stretch, so each still lies inside its owner. Powwow's noun and verb had identical rows, and the third landing converted only one of them. The holds landing gives the noun's run its row.

## Clauses that had moved to the end of their sense

The moved-text batches had set GCIDE's clauses and examples after the last printed text of the sense, often behind a citation or a quotation, before the ruling that later words stay where GCIDE set them. Kill-joy read "a dispiriting person. W. Black. a spoilsport." The user confirmed on 2026-12-25 that these belong back in their sentences. 1,071 of the 1,255 moves return, in 984 entries, and Kill-joy reads "a dispiriting person; **a spoilsport**. W. Black." The [ledger](dictionary-audit-later-clauses-in-place.jsonl) has a row for each move.

A script undoes each move, aligns the printed words of the entry before and after, and writes a row for each run that now differs. Hiding the marked words leaves the same printed words in all 984 entries. The printed marks differ in 58, where an unmarked dash or period belonged to the later words. Twenty-three entries were set by hand, twelve of them because one move held both a clause and a separate note.

184 moves stay as they were:

- **106 are units of their own**, such as an added sense, a compound, a synonym list or an "[Also spelled …]" note, or would open the printed definition, as Pennoncelle's "A small pennon borne on a lance." would before "See Pencel."
- **45 open a definition whose printed first word has a capital**, such as Moslem's "An adherent of Islam" before "A Mussulman".
- **6 stand where GCIDE changed a printed mark**, as in Over's "as, when will the play be over?" for the printed period.
- **27 stand where a later batch rewrote the text.**

## Holds

17 holds on later words in an etymology or at the end of a printed sentence close under the ruling.

- **Marked in place already:** Adenalgy, Alexipyretic, Orc, Phaenogamia and Shogun in their etymologies, and Nickel, Curacoa, Coffee and Hierophant at the end of a printed sentence.
- **Returned by this batch:** Buddha, Camellia, Chauvinism, Nankeen, Blarney and Echinococcus.
- **A rewording:** Perineum's "about +" stands where the print sets a comma, so the print stays.
- **Split at the printed period:** Palometa's row ran across the period after "pompano", and its two rows now mark only GCIDE's words.

4 stay open with new questions. Forefinger's "finger" would stand twice in its owner, which an exact row can now mark, and its hold waits on a landing that returns it. Pepper's row runs across the printed period after "the bell pepper". Split there, it fails the register test, because restored-wording-2-Pepper-60c5a0 declares "capsicum chinense these contain varying levels" as one kept span and the test compares words without their marks. Ganesha's later words follow a comma that GCIDE set for the printed "or". Capsicum's row on a web address is `uncertain` and runs on into a later definition.

## Questions for the owner

1. Should the build mark the punctuation GCIDE set around its words, or should the 1913 view keep it? 441 runs depend on the answer.
2. Should the kept-text test divide a declared span at a printed mark? Pepper waits on it.
3. Does an `uncertain` row's later run return marked once its category is settled? Freightage and Capsicum wait on it.

The landings also found rows that were wrong before this batch. 41 register row groups on restored entries mark nothing, among them Pepper's "chili pepper;" and Camellia's "1.", and Mackerel's and Pocket's rows have no owner.

## Landings and cost

| Landing | Commit           | Keys                    | Returned | Marked rows | Rewording | Left out |
| ------- | ---------------- | ----------------------- | -------: | ----------: | --------: | -------: |
| 1       | `506b8c8`        | -graph to Forget-me-not |      330 |         346 |        36 |       27 |
| 2       | `fd0d3db`        | Foster to Moccasin      |      316 |         325 |        31 |       44 |
| 3       | `5cba77e`        | Mocha to Zirconia       |      316 |         321 |        29 |       46 |
| 4       | holds            | Powwow                  |        0 |           1 |         0 |        0 |
| 5       | later-marks-b    | repeated words          |       74 |         106 |         0 |      -74 |
| 6       | later-text-marks | Knit                    |        1 |           1 |         0 |       -1 |

Part 1 was undone once before it landed, when the register test failed on Aard-wolf. Part 2 was undone once, when `gone.ts` reported the Luny ambiguity and the test failed on Glutton's kept text. The fix chose, among equivalent places for a run, the one whose text a ledger declares kept. Pepper's split was undone in the holds landing. The batch made no model reading or proofreading calls, because a script checks every change against the record before it and against the build. The work ran from 17:11Z to 18:05Z on 2026-12-21, and the session meter stood at all=49 at the start and before each of the four landings.
