# Pronunciations compared with the third page reading

The [third blind reading](dictionary-audit-sample-reading.md) of the printed pages writes out every pronunciation again. This batch compares those pronunciations with the record and has GPT-6.3-Astra (Astra) read crops of the 1898 printing where they differ. Astra also reads the record's own pronunciations that the [existing-pronunciation audit](dictionary-audit-pronunciation-existing.md) settled from the page readings and a closer reading by Claude alone. Of 9,613 pronunciations read, 244 are corrected to the print, 9,207 are confirmed and 162 are held. The [ledger](dictionary-audit-pronunciation-third-reading.jsonl) has a row for each, with the record's value, every reading, the view of the page where one was made, and the rule.

## Method

1. `compare.py` pairs each pronunciation of the third reading with its record entry by the pronunciation pass's own pairing, and folds both into the readers' notation. A headword of a braced group pairs with the pronunciation set after it where the entry holds a single heading of its letters. A pair that differs in a letter, a stress, a syllable break or a mark is a lead.
2. Leads whose only difference is a tick on a long vowel that the record has and the third reading lacks are set aside, for the reason given under the pilot below.
3. The pass's crop placer cuts the entry's opening lines from the 1898 printing. Astra reads each crop blind at high reasoning effort, 16 crops a call, and marks each reading certain or uncertain.
4. The pass's rule settles each row. The pronunciation changes where Astra and one other reading give the same letters, stresses and marks. The other reading can be a further blind reading of the crop by Opus or Fable, an earlier crop reading on file, or a reading of the page, the third reading included. A page reading does not count where the change would take away a mark of a kind readers miss. Accent weights come from the headword, as in the pass.
5. A correction waits for a view of the page where it changes a letter, takes away a mark of a kind readers miss or a mark below a letter, or rests on a reading Astra marks uncertain. A headless Opus call looks at the enlarged crop beside the candidate readings, in random order, and says which one the page prints, or neither. A contradiction Astra marks uncertain counts as no evidence until the view shows Astra's reading, and so does a view that marks itself uncertain until a look by eye settles it.
6. A correction that the pronunciation pass took back after a view of the page stays held.
7. Where the record spells out a pronunciation that the print gives only in part, a correction sets the printed part and keeps the record's respelling as `data-full`, under the [ruling on abbreviated pronunciations](../.agents/skills/dictionary-audit/references/sources-and-lexical-behavior.md#editorial-rulings).

## What the pilot measured

On the 580 pages, 32,754 pronunciations of the third reading pair with a whole pronunciation in the record, and 3,272 of them (10.0%) are leads. Astra read a random 300 leads, and each contradiction was viewed on the page. 12 are record errors: 12 of 300, 4.0% (2.3% to 6.9%).

In 2,262 leads the only difference is a tick that the record has. The third reader misses ticks at page scale, and Astra gave the record's reading for 194 of the 195 such leads in the sample. Setting them aside leaves 1,010 leads, 31% of the cost, and keeps 11 of the 12 errors. The one lost is Dictyogen, whose wrong letter the third reading shares with the record, so its lead showed only the tick.

All 13 contradictions that Astra marked certain in the sample were record errors. Both that it marked uncertain, Nepa and Supermaxillary, were misreadings.

## Results

| Rows                                                                       |  Read | Corrected | Confirmed | Held |
| -------------------------------------------------------------------------- | ----: | --------: | --------: | ---: |
| A random sample of 300 leads                                               |   300 |        11 |       285 |    4 |
| The other leads left by the filter                                         |   906 |        81 |       783 |   42 |
| The record's own pronunciations that the existing-pronunciation audit read | 1,183 |        77 |     1,059 |   47 |
| Leads on later pages or new to the record                                  | 1,285 |        44 |     1,209 |   32 |
| Headwords of braced groups                                                 |    59 |        14 |        41 |    4 |
| Leads that differ only by a tick the record has                            | 5,880 |        17 |     5,830 |   33 |
| All                                                                        | 9,613 |       244 |     9,207 |  162 |

- Among the filtered leads the sample did not hold, 81 of 906, 8.9% (7.3% to 11.0%) are record errors.
- Among the record's own pronunciations that the existing-pronunciation audit read, 77 of 1,183, 6.5% (5.2% to 8.1%) are record errors.
- Among the leads on later pages or new to the record, 44 of 1,285, 3.4% (2.6% to 4.6%) are record errors.
- Among the headwords of braced groups, 14 of 59, 23.7% (14.7% to 36.0%) are record errors.
- Among the leads that differ only by a tick the record has, 17 of 5,880, 0.3% (0.2% to 0.5%) are record errors.

101 corrections and uncertain contradictions were viewed on the page. The view showed Astra's reading for 90, the record's for 4, the third reading's for 1 and none of them for 6. To check the views, 9 of the same crops were also read by eye, and 9 of the looks agree with the view. 5 more corrections were looked at by eye where the readings on file disagree, and the page shows Astra's reading in 5.

**Corrections.** 40 of them set the printed part of a pronunciation the record spells out.

| Corrected because Astra and                                                                                                                                                                                                                            | Pronunciations |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------: |
| an earlier blind reading of an enlarged crop                                                                                                                                                                                                           |            114 |
| the first reading of the page                                                                                                                                                                                                                          |             49 |
| a further blind reading by Fable                                                                                                                                                                                                                       |             39 |
| the third reading of the page                                                                                                                                                                                                                          |             35 |
| the second reading of the page                                                                                                                                                                                                                         |              4 |
| a further blind reading by Opus                                                                                                                                                                                                                        |              1 |
| the respelling in the definition is corrected to the print: both blind readings of the page and a blind reading of an enlarged crop of the 1898 printing by GPT-6.3-Astra give the heavy accent where the record kept the transcription's double quote |              1 |
| a printed pronunciation the record lacked is added: blind readings of an enlarged crop of the 1898 printing by GPT-6.3-Astra and by Fable give it, mark for mark, and both blind readings of the page give its letters and stresses                    |              1 |

**Held.**

| Held because                                                                                                                                                                            | Pronunciations | Entries                                                                                                         |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------: | --------------------------------------------------------------------------------------------------------------- |
| its syllables or stresses do not line up with the headword                                                                                                                              |             40 | Ambrosia, Balancereef, Balsamation, Balsamiferous, Breechcloth, Calamistration, Caravan, Colophony, and others  |
| the crop cut to show the entry alone shows another headword of the same spelling                                                                                                        |             33 | Beche de mer, Decomposition, Delirant, Electrophorus, Enterocele, Enterocoele, Formal, Geodephagous, and others |
| it holds something other than a respelling                                                                                                                                              |             23 | A, Arbitrage, Chamois, Excerpt, Form, Forte, Forthwith, Foulard, and others                                     |
| Astra gives a reading that no other reader gives, and a further reading gives the pronunciation of the record                                                                           |             17 | Adequately, Allwhere, Bilocation, Cremaillere, Divertissement, Dreadful, Fetation, Figurine, and others         |
| the reading is that of an entry with the same headword                                                                                                                                  |              8 | Adversary, Alternate, Dog, Even, Indian, Pestle, Posture, Quarter                                               |
| Astra finds no pronunciation in the crop                                                                                                                                                |              7 | Amour propre, Antiperistasis, Keraunograph, Orthodoxality, Pierage, Radioli, Reset                              |
| Astra and a reading of the page lack a mark that readers miss and the record has                                                                                                        |              6 | Ampullated, Delightful, Meninges, Perjure, Repossess, Supermaxillary                                            |
| Astra gives a reading that no other reader gives                                                                                                                                        |              5 | Anlace, Antisplenetic, Cabezon, Criosphinx, Microspectroscope                                                   |
| the page viewed enlarged sets the vowel upright with no mark, not the italic letter the correction set, and a mark lost from one impression waits for the second printing               |              5 | Backhander, Bur fish, Disjunct, Pusillanimously, Rebuttal                                                       |
| not read                                                                                                                                                                                |              4 | Rangle, Ranula, Ranunculaceous, Ranunculus                                                                      |
| the page viewed enlarged does not show the reading                                                                                                                                      |              3 | Contentful, Gyrencephala, Lituite                                                                               |
| Astra marks its reading uncertain and the page does not show it                                                                                                                         |              3 | Innocuous, Nepa, Sulphocyanogen                                                                                 |
| the view of the page does not settle the mark                                                                                                                                           |              2 | Antilogarithm, Ton                                                                                              |
| a correction from ẽ to ĕ waits for a view of the 1907 or 1895 page, because the print sets both beside each other                                                                       |              2 | Baptistry, Hysterophyte                                                                                         |
| the record gives the entry's heading no pronunciation, and the one after it belongs to a later headword                                                                                 |              1 | Coordinate                                                                                                      |
| both blind readings of the page give a hyphen or a semicolon that worn type has lost from the crop of the 1898 printing, as the pronunciation pass set it                               |              1 | Discouragement                                                                                                  |
| the print drops the second t of "stȧ-tĭs′tĭk", a misprint that the record's reading corrects                                                                                            |              1 | Statistical                                                                                                     |
| a view of the page in the pronunciation pass held this correction back: the readings of the crop and of the page divide between a short and a long i, and the print does not show which |              1 | Witen                                                                                                           |

## Pronunciations added to braced headings

The record holds many headwords in braced groups (`<div class="mhw">`), where the print sets two or more headwords for one definition, either under a curly brace or run on with commas. The headword pronunciation pass held back every entry with several headwords, so these headings kept no pronunciation where the print gives one. A random 60 of the 1,336 such headings on the third reading's 600 pages were viewed on the 1898 printing, and 59 are real omissions, 98% (91% to 100%). In 58 the print sets a pronunciation after the heading. In one the print sets it after the brace for the group, and the record has none. In the last, the record carries the group's pronunciation after another heading.

Across the dictionary, both earlier page readings give a pronunciation for 3,224 braced headings that the record leaves without one, where each reading gives the heading once in the same place. Pairing the headings that the readings give in other ways finds 1,079 more: a later line of a group that a reading starts without its ¶ mark, a heading run on after a comma or "or" on the same line, a line that a reading gives twice, and a column that the readers split at different lines. Another 7 have letters that the record holds under several braced headings, and the headings beside them on the page tell them apart. Astra read each on an enlarged crop of the 1898 printing, and 3,784 are added after their heading, inside the group, as the record writes the braced groups that carry pronunciations. 202 are added after the brace of their group, where a view of the enlarged crop shows the print sets the group's pronunciation there. 428 are held. 16 crops of the first pairing show the line after their heading, and cut again 14 of them give the pronunciation.

The record sets some run-on groups in a `<div class="mhw">` with no curly brace, and the pairing above passes over them. Across the dictionary, 309 such headings have a pronunciation in both earlier page readings and a single heading of their letters in the record, and 269 of them are added after the heading.

| Added because                                                                                                                                                                                                                                  | Pronunciations |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------: |
| both blind readings of the page and a blind reading of an enlarged crop of the 1898 printing by GPT-6.3-Astra give it, mark for mark                                                                                                           |          2,567 |
| blind readings of an enlarged crop of the 1898 printing by GPT-6.3-Astra and by Fable give it, mark for mark, and both blind readings of the page give its letters and stresses                                                                |          1,657 |
| blind readings of an enlarged crop of the 1898 printing by GPT-6.3-Astra and by Fable give it, mark for mark, and a blind reading of the page gives its letters and stresses                                                                   |             26 |
| both blind readings of the page and a blind reading of an enlarged crop of the 1898 printing by GPT-6.3-Astra give it, mark for mark, and a headless Opus view of the crop chooses it over a further reading that differs                      |              3 |
| both blind readings of the page and a blind reading of an enlarged crop of the 1898 printing by GPT-6.3-Astra give it, mark for mark, and the heading takes the division into syllables that both page readings and Astra give, Chi-rur′gic-al |              1 |
| blind readings of an enlarged crop of the 1898 printing by GPT-6.3-Astra and by Opus give it, mark for mark, and both blind readings of the page give its letters and stresses                                                                 |              1 |

Headless Opus calls viewed the enlarged crops of a random sample of the additions that Astra marks certain, 40 from each batch of leads or all of a smaller batch, 342 in all. 341 show the added reading, and the other is held. Views of the 265 where Astra marks its reading uncertain show the reading in 253, which are added, and the others are held.

| Held because                                                                                                                                                                         | Pronunciations |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------: |
| its syllables or stresses do not line up with the headword                                                                                                                           |            134 |
| the further reading of the crop does not give Astra's reading                                                                                                                        |             89 |
| Astra finds no pronunciation in the crop                                                                                                                                             |             71 |
| the page line it was read from belongs to another heading of the same letters, a plain heading of this record or another, and the page readings give it none on its own group's line |             47 |
| the headword's own stress marks are unsound                                                                                                                                          |             46 |
| the crop cut to show the entry alone shows another headword of the same spelling                                                                                                     |             32 |
| it holds something other than a respelling                                                                                                                                           |             15 |
| the page viewed enlarged does not show the reading                                                                                                                                   |             13 |
| the record already sets one pronunciation for the group                                                                                                                              |              8 |
| no page reading gives the letters and stresses of the crop readings                                                                                                                  |              8 |
| the page line it was read from is homograph 1's Fuze                                                                                                                                 |              1 |
| the page line it was read from is the entry Thing                                                                                                                                    |              1 |
| the further readings by Fable and Opus find no pronunciation in the crop, which may show another line                                                                                |              1 |
| the page line it was read from is homograph 0's Wen                                                                                                                                  |              1 |
| the page line it was read from is the entry Wynn                                                                                                                                     |              1 |

## Placeholders replaced with the printed pronunciation

A composite placeholder such as "(?; 277)" or "(? or ?)" stands where the conversion lost a printed pronunciation and kept only its frame, and the [restoration rule](../.agents/skills/dictionary-audit/references/sources-and-lexical-behavior.md) brings it back from the print where the print is legible. Both earlier page readings give a pronunciation at 60 of the 82 composite placeholders in the record, and Astra read each on an enlarged crop of the 1898 printing. 33 are replaced where Astra and both page readings give the same pronunciation mark for mark, or where a further blind reading by Fable gives Astra's reading and both page readings give its letters and stresses. The guide number stays, as in Confidante's "(kŏn′fĭ-dănt′; 277)". Views of 31 of them by a headless Opus call show the reading in 31. 27 are held.

| Replaced because                                                                                                                                                                | Pronunciations |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------: |
| blind readings of an enlarged crop of the 1898 printing by GPT-6.3-Astra and by Fable give it, mark for mark, and both blind readings of the page give its letters and stresses |             21 |
| both blind readings of the page and a blind reading of an enlarged crop of the 1898 printing by GPT-6.3-Astra give it, mark for mark                                            |             12 |

| Held because                                                                                               | Pronunciations |
| ---------------------------------------------------------------------------------------------------------- | -------------: |
| the further reading of the crop does not give Astra's reading                                              |             13 |
| its syllables or stresses do not line up with the headword                                                 |             11 |
| Astra finds no pronunciation in the crop                                                                   |              1 |
| a placeholder is replaced only where both page readings give the letters and stresses of the crop readings |              1 |
| it holds something other than a respelling                                                                 |              1 |

The other 22 placeholders are not read: 13 whose letters the record holds under several headings where the page line names no other heading of the group, 4 that a page reading gives without a whole pronunciation, 4 that the two readings give in different places, and Mephistophelian, whose heading the braced pairing already holds.

## Not compared

- 83 headwords of braced groups on the 1220 pages that the pairing cannot place, because the record holds more than one heading of their letters, or sets the heading outside a braced group with a pronunciation after it that is not compared, or the page readings do not give it once each, such as Al-lan′toid and Al-chym′ic.
- 1,562 braced headings across the dictionary with no pronunciation of their own or of their group. 395 are in Supplement entries and 28 in entries of other later sources, which the earlier page readings do not cover. 197 have letters that the record holds under several braced headings, where the page does not tell them apart. No earlier page reading gives 160 as a heading of its own, and the two readings give 126 in different places. A page reading gives 226 without a pronunciation, and for 10 the readings repeat a pronunciation of the group or the group holds a placeholder. The other 420 are held in the ledger.
- 578 headings of run-on groups with no pronunciation of their own or of their group. 263 have letters that the record holds more than once, 90 are in Supplement entries or entries of other later sources, and no earlier page reading gives 146 as a heading of its own. A page reading gives 33 without a pronunciation, the two readings give 3 in different places, 42 are held in the ledger, and for the other 1 the readings repeat a pronunciation that the record sets after another heading of the group.
- Pronunciations where the record and the third reading share an error. These make no lead, so every rate above is a lower bound.
